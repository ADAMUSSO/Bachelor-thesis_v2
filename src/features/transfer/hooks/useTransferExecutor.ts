// src/features/transfer/hooks/useTransferExecutor.ts
import { useState } from 'react';
import type { TransferRoute, TransferStep } from '../types';
import { useEvmWallet } from '../../../hooks/useEvmWallet';
import { useSubstrateWallet } from '../../../hooks/useSubstrateWallet';

export type ExecutionStatus = 'idle' | 'running' | 'completed' | 'failed';

export function useTransferExecutor() {
  const { signer: evmSigner } = useEvmWallet();
  const { selectedAccount: substrateAccount } = useSubstrateWallet(); 

  const [status, setStatus] = useState<ExecutionStatus>('idle');
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  
  // PRIDANÉ: recipientAddress parameter
  const executeRoute = async (route: TransferRoute, recipientAddress: string) => {
    if (!route || route.steps.length === 0) return;
    if (!recipientAddress) {
        setError("Recipient address is missing");
        setStatus('failed');
        return;
    }

    setStatus('running');
    setError(null);
    setCurrentStepIndex(0);

    try {
      // Slučka cez všetky kroky
      for (let i = 0; i < route.steps.length; i++) {
        setCurrentStepIndex(i);
        const step = route.steps[i];

        step.status = 'active';
        
        console.log(`🚀 Spúšťam krok ${i + 1}/${route.steps.length}: ${step.label}`);

        // Odovzdávame recipientAddress do kroku
        await executeStep(step, recipientAddress); 
        
        step.status = 'completed';
        console.log(`✅ Krok ${i + 1} hotový.`);
      }

      setStatus('completed');
    } catch (err: any) {
      console.error("Execution failed:", err);
      setError(err.message || 'Unknown error occurred');
      setStatus('failed');
      
      if (route.steps[currentStepIndex]) {
        route.steps[currentStepIndex].status = 'failed';
      }
    }
  };

  // PRIDANÉ: recipientAddress parameter
  const executeStep = async (step: TransferStep, recipientAddress: string) => {
    return new Promise<void>((resolve, reject) => {
      
      setTimeout(() => {
        
        // --- LI.FI LOGIC ---
        if (step.provider === 'lifi') {
           if (!evmSigner) { reject(new Error("EVM Wallet not connected")); return; }
           
           // Tu by sa volalo: lifi.executeRoute(...) s toAddress: recipientAddress
        } 
        
        // --- SNOWBRIDGE LOGIC ---
        else if (step.provider === 'snowbridge') {
           console.log(`-> Snowbridge: Sending ETH -> Substrate (${recipientAddress})`);
           // Tu by sa volal Snowbridge context
        } 
        
        // --- PARASPELL LOGIC ---
        else if (step.provider === 'paraspell') {
           if (!substrateAccount) { reject(new Error("Substrate Wallet not connected")); return; }
           
           console.log(`-> ParaSpell: XCM to ${recipientAddress}`);
           // Tu by sa volal ParaSpell builder
        }

        resolve();
      }, 2000); 
    });
  };

  return {
    executeRoute,
    status,
    currentStepIndex,
    error,
    reset: () => {
      setStatus('idle');
      setCurrentStepIndex(0);
      setError(null);
    }
  };
}