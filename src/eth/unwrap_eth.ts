// src/eth/unwrap_eth.ts
import { ethers } from 'ethers';

const WETH_ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';

const WETH_ABI = [
  'function withdraw(uint256 wad)',
  'function balanceOf(address) view returns (uint256)',
];

export async function unwrapETH(amount: string, signer: ethers.Signer): Promise<string> {
  if (!WETH_ADDRESS) throw new Error('Missing WETH address');
  
  const weth = new ethers.Contract(WETH_ADDRESS, WETH_ABI, signer);

  // Pri unwrap voláme funkciu withdraw s parametrom (suma vo Wei)
  const tx = await weth.withdraw(ethers.parseEther(amount));
  
  const receipt = await tx.wait();
  
  return receipt?.hash ?? tx.hash;
}