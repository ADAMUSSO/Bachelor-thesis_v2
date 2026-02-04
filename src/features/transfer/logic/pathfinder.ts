// src/features/transfer/logic/pathfinder.ts
import type { Chain, Token } from '../../../types/unified';
import type { TransferRoute, TransferStep, StepProvider } from '../types';
import { isEVM, isEthereumL1, isAssetHub, isParachain, isSubstrate } from './chainUtils';

// Pomocná funkcia na vytvorenie kroku
// Pridali sme 'amount' do parametrov aj do objektu
const createStep = (
  index: number,
  provider: StepProvider,
  label: string,
  fromChain: Chain,
  toChain: Chain,
  fromToken: Token,
  toToken: Token,
  amount: string
): TransferStep => ({
  id: `step-${index}`,
  provider,
  label,
  fromChain,
  toChain,
  fromToken,
  toToken,
  amount, // Ukladáme sumu do kroku
  status: 'pending'
});

export const findRoute = async ( // Zmenené na async (pre future-proof API volania)
  sourceChain: Chain,
  destChain: Chain,
  sourceToken: Token,
  destToken: Token,
  amount: string,        // PRIDANÉ: Suma na prevod
  senderAddress: string  // PRIDANÉ: Adresa odosielateľa (pre quote)
): Promise<TransferRoute | null> => {
  
  const steps: TransferStep[] = [];
  let currentChain = sourceChain;
  let currentToken = sourceToken;

  console.log(`Pathfinder: Hľadám trasu z ${sourceChain.name} do ${destChain.name} pre ${amount} ${sourceToken.symbol}`);

  // --- SCENÁR 1: EVM -> EVM (LI.FI) ---
  if (isEVM(sourceChain) && isEVM(destChain)) {
    steps.push(createStep(1, 'lifi', 'Bridge & Swap via LI.FI', sourceChain, destChain, sourceToken, destToken, amount));
    return { id: 'route-evm-evm', steps };
  }

  // --- SCENÁR 2: Substrate -> Substrate (ParaSpell) ---
  if (isSubstrate(sourceChain) && isSubstrate(destChain)) {
    steps.push(createStep(1, 'paraspell', 'XCM Transfer via ParaSpell', sourceChain, destChain, sourceToken, destToken, amount));
    return { id: 'route-sub-sub', steps };
  }

  // --- SCENÁR 3: EVM -> Substrate (Cross-Chain Saga) ---
  if (isEVM(sourceChain) && isSubstrate(destChain)) {
    
    // KROK A: Dostať sa na Ethereum L1 (ak sme na L2)
    if (!isEthereumL1(sourceChain)) {
      const l1ChainId = sourceChain.isTestnet ? 11155111 : 1; 
      
      const l1Chain: Chain = { 
        ...sourceChain, 
        uniqueId: 'ethereum-l1', 
        name: 'Ethereum L1', 
        chainId: l1ChainId 
      }; 
      const l1Token = { ...sourceToken, chainId: l1ChainId, symbol: 'WETH' }; 

      steps.push(createStep(
        steps.length + 1, 
        'lifi', 
        `Bridge ${sourceChain.name} -> Ethereum L1`, 
        sourceChain, 
        l1Chain, 
        sourceToken, 
        l1Token,
        amount
      ));

      currentChain = l1Chain;
      currentToken = l1Token;
    }

    // KROK B: Ethereum L1 -> AssetHub (Snowbridge)
    if (isAssetHub(destChain)) {
      steps.push(createStep(
        steps.length + 1,
        'snowbridge',
        'Bridge Ethereum -> AssetHub',
        currentChain,
        destChain,
        currentToken,
        destToken,
        amount
      ));
    } else {
      // AssetHub medzikrok
      const assetHub: Chain = {
        uniqueId: 'assethub',
        name: 'AssetHub',
        type: 'substrate',
        isTestnet: destChain.isTestnet,
        paraId: 1000,
        relayChain: destChain.relayChain
      };
      
      const assetHubToken = { ...currentToken, chainId: 'assethub', symbol: currentToken.symbol }; 

      steps.push(createStep(
        steps.length + 1,
        'snowbridge',
        'Bridge Ethereum -> AssetHub',
        currentChain,
        assetHub,
        currentToken,
        assetHubToken,
        amount
      ));

      // KROK C: AssetHub -> Parachain (ParaSpell)
      steps.push(createStep(
        steps.length + 1,
        'paraspell',
        `XCM AssetHub -> ${destChain.name}`,
        assetHub,
        destChain,
        assetHubToken,
        destToken,
        amount
      ));
    }

    return { id: 'route-evm-substrate-saga', steps };
  }

  return null; 
};