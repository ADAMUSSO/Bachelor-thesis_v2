import { ethers } from 'ethers';

/**
 * Prevedie BigInt (napr. 10000000000n) na ľudské číslo (napr. "1.0")
 */
export function formatAmount(amount: bigint | string, decimals: number): string {
  try {
    // ethers.formatUnits zvláda aj stringy, aj biginty
    const formatted = ethers.formatUnits(amount, decimals);
    
    // Odstránime zbytočné nuly na konci (napr. "1.50000" -> "1.5")
    // Ak je to "1.0", necháme "1"
    return formatted.replace(/(\.[0-9]*[1-9])0+$|\.0*$/, '$1');
  } catch (e) {
    console.error("Format error:", e);
    return "0";
  }
}

/**
 * Prevedie ľudské číslo (napr. "1.5") na BigInt pre blockchain
 */
export function parseAmount(amount: string, decimals: number): bigint {
  try {
    if (!amount) return 0n;
    return ethers.parseUnits(amount, decimals);
  } catch (e) {
    console.error("Parse error:", e);
    return 0n;
  }
}