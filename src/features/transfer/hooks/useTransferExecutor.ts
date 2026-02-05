// src/features/transfer/hooks/useTransferExecutor.ts
import { useState } from 'react';
import type { TransferRoute, TransferStep } from '../types';
import type { JsonRpcSigner } from 'ethers';
import type { InjectedAccountWithMeta } from '@polkadot/extension-inject/types';

export type ExecutionStatus = 'idle' | 'running' | 'completed' | 'failed';

export function useTransferExecutor() {
  const [status, setStatus] = useState<ExecutionStatus>('idle');
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setStatus('idle');
    setCurrentStepIndex(0);
    setError(null);
  };

  const executeRoute = async (
    route: TransferRoute,
    recipientAddress: string,
    wallets: {
      evmSigner: JsonRpcSigner | null;
      substrateAccount: InjectedAccountWithMeta | null;
    }
  ) => {
    setStatus('running');
    setError(null);
    setCurrentStepIndex(0);

    try {
      for (let i = 0; i < route.steps.length; i++) {
        setCurrentStepIndex(i);
        await executeStep(route.steps[i], recipientAddress, wallets);
      }
      setStatus('completed');
    } catch (e: any) {
      setError(e?.message ?? String(e));
      setStatus('failed');
      throw e;
    }
  };

  const executeStep = async (
    step: TransferStep,
    recipientAddress: string,
    wallets: {
      evmSigner: JsonRpcSigner | null;
      substrateAccount: InjectedAccountWithMeta | null;
    }
  ) => {
    // zatiaľ placeholder – sem pôjdu adaptery
    if (step.provider === 'lifi') {
      if (!wallets.evmSigner) throw new Error('EVM wallet not connected');
    }
    if (step.provider === 'snowbridge') {
      if (!wallets.evmSigner) throw new Error('EVM wallet not connected');
    }
    if (step.provider === 'paraspell') {
      if (!wallets.substrateAccount) throw new Error('Substrate wallet not connected');
    }

    await new Promise((r) => setTimeout(r, 400));
  };

  return { status, currentStepIndex, error, executeRoute, reset };
}
