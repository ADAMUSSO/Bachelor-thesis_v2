// src/eth/wrap_eth.ts
import { ethers } from 'ethers';

// Sepolia WETH Address (ak chceš iné siete, toto bude treba ťahať z configu)
const WETH_ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';

const WETH_ABI = [
  'function deposit() payable',
  'function balanceOf(address) view returns (uint256)',
];

export async function wrapETH(amount: string, signer: ethers.Signer): Promise<string> {
  if (!WETH_ADDRESS) throw new Error('Missing WETH address');
  
  // Vytvorenie inštancie kontraktu
  const weth = new ethers.Contract(WETH_ADDRESS, WETH_ABI, signer);

  // Odoslanie transakcie (Value posielame ako ETH)
  const tx = await weth.deposit({ value: ethers.parseEther(amount) });
  
  // Čakanie na potvrdenie
  const receipt = await tx.wait();
  
  return receipt?.hash ?? tx.hash;
}