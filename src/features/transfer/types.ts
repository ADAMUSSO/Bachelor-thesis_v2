// src/features/transfer/types.ts

import type { Chain, Token } from '../../types/unified';

export type StepProvider = 'lifi' | 'paraspell' | 'snowbridge';
export type StepStatus = 'pending' | 'active' | 'completed' | 'failed';

export interface TransferStep {
  id: string;
  provider: StepProvider;
  label: string;
  fromChain: Chain;
  toChain: Chain;
  fromToken: Token;
  toToken: Token;
  
  // !!! TOTO TU CHÝBALO !!!
  amount: string; 
  
  status: StepStatus;
}

export interface TransferRoute {
  id: string;
  steps: TransferStep[];
}