/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  FileText, 
  Download, 
  X, 
  Loader2, 
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Wallet,
  CheckCircle2,
  Table as TableIcon,
  ChevronRight,
  ListOrdered
} from 'lucide-react';
import { Transaction, StatementMetadata } from './types';
import { extractTransactions } from './services/geminiService';
import { transactionsToCSV, downloadCSV } from './utils/csvUtils';
import { cn, formatCurrency, formatDate } from './lib/utils';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [metadata, setMetadata] = useState<StatementMetadata>({});
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'table' | 'csv'>('table');

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg']
    },
    maxFiles: 1
  } as any);

  const handleProcess = async () => {
    if (!file) return;

    if (file.size === 0) {
      setError('The selected file is empty. Please upload a valid bank statement.');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          if (!result) {
            reject(new Error('Failed to read file: content is empty'));
            return;
          }
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = () => reject(new Error('Failed to read file: ' + reader.error?.message));
        reader.onabort = () => reject(new Error('File reading was aborted'));
      });
      reader.readAsDataURL(file);
      const base64 = await base64Promise;

      console.log('Processing file:', file.name, 'Size:', file.size, 'Type:', file.type);
      const result = await extractTransactions(base64, file.type || 'application/pdf');
      console.log('Extraction results:', result);
      setTransactions(result.transactions);
      setMetadata(result.metadata);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setTransactions([]);
    setMetadata({});
    setError(null);
  };

  const totalIncome = transactions
    .filter(t => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const netBalance = totalIncome - totalExpense;

  const csvContent = transactionsToCSV({ metadata, transactions });

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#1A1A1A] rounded-lg flex items-center justify-center">
              <TableIcon className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">LedgerLens</h1>
          </div>
          {transactions.length > 0 && (
            <button 
              onClick={() => downloadCSV(csvContent, `statement_${metadata.accountHolder?.replace(/\s+/g, '_') || 'ledger'}.csv`)}
              className="flex items-center gap-2 bg-[#1A1A1A] text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-black transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto mb-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h2 className="text-4xl font-light mb-4 text-[#1A1A1A]">
              Extract Transactions with <span className="font-semibold">AI Precision</span>
            </h2>
            <p className="text-gray-500 text-lg leading-relaxed">
              Upload your bank statements in PDF or image format. 
              Our AI automatically identifies dates, amounts, descriptions, and categories.
            </p>
          </motion.div>
        </div>

        {/* Upload Section */}
        <div className="max-w-3xl mx-auto">
          {!file ? (
            <div
              {...getRootProps()}
              className="cursor-pointer"
            >
              <input {...getInputProps()} />
              <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={cn(
                  "border-2 border-dashed rounded-3xl p-12 text-center transition-colors duration-200",
                  isDragActive ? "border-[#1A1A1A] bg-gray-50" : "border-gray-200 bg-white hover:border-gray-300"
                )}
              >
                <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Upload className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-xl font-medium mb-2">Drop your bank statement here</h3>
                <p className="text-gray-400">PDF, PNG, or JPEG up to 10MB</p>
              </motion.div>
            </div>
          ) : (
            <div className="space-y-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-gray-200 rounded-3xl p-6 flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#F0F2F5] rounded-xl flex items-center justify-center">
                    <FileText className="w-6 h-6 text-[#1A1A1A]" />
                  </div>
                  <div>
                    <h4 className="font-medium text-lg leading-tight truncate max-w-[200px] sm:max-w-xs">{file.name}</h4>
                    <p className="text-gray-400 text-sm">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </div>
                {!isProcessing && (
                  <button 
                    onClick={clearFile}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                )}
              </motion.div>

              {!transactions.length && !isProcessing && (
                <button
                  onClick={handleProcess}
                  className="w-full bg-[#1A1A1A] text-white py-4 rounded-3xl font-semibold text-lg hover:bg-black transition-all shadow-lg shadow-black/5"
                >
                  Start Extraction
                </button>
              )}
            </div>
          )}

          {isProcessing && (
            <div className="mt-8 space-y-6">
              <div className="flex flex-col items-center gap-4 text-center">
                <Loader2 className="w-10 h-10 text-[#1A1A1A] animate-spin" />
                <div>
                  <h3 className="text-xl font-medium">Analyzing Statement</h3>
                  <p className="text-gray-400">Our AI is reading your transactions. This usually takes 10-20 seconds.</p>
                </div>
              </div>
              <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-[#1A1A1A]"
                  initial={{ width: "0%" }}
                  animate={{ width: "95%" }}
                  transition={{ duration: 15, ease: "linear" }}
                />
              </div>
            </div>
          )}

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 bg-red-50 border border-red-100 rounded-2xl p-4 flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm font-medium">{error}</p>
            </motion.div>
          )}
        </div>

        {/* Results Section */}
        <AnimatePresence>
          {transactions.length > 0 && !isProcessing && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-16 space-y-8"
            >
              {/* Account Metadata Card */}
              <div className="bg-[#1A1A1A] text-white rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden">
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h3 className="text-gray-400 text-sm font-bold uppercase tracking-widest mb-4">Account Details</h3>
                    <div className="space-y-4">
                      <div>
                        <div className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Account Holder</div>
                        <div className="text-2xl font-semibold leading-tight">{metadata.accountHolder || 'Not Detected'}</div>
                      </div>
                      <div className="flex gap-12">
                        <div>
                          <div className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Account Number</div>
                          <div className="text-lg font-medium font-mono">{metadata.accountNumber || '••••••••'}</div>
                        </div>
                        <div>
                          <div className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Period</div>
                          <div className="text-lg font-medium">{metadata.statementPeriod || '---'}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col justify-end md:items-end">
                    <div className="space-y-4 text-right">
                      {(metadata.openingBalance !== undefined) && (
                        <div>
                          <div className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Opening Balance</div>
                          <div className="text-xl font-medium text-gray-300">{formatCurrency(metadata.openingBalance)}</div>
                        </div>
                      )}
                      {(metadata.closingBalance !== undefined) && (
                        <div>
                          <div className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Closing Balance</div>
                          <div className="text-3xl font-bold text-white">{formatCurrency(metadata.closingBalance)}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                {/* Decorative element */}
                <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white border border-gray-100 p-6 rounded-[2rem] shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center">
                      <ListOrdered className="w-5 h-5 text-gray-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-400 tracking-wide uppercase">Total Transactions</span>
                  </div>
                  <div className="text-3xl font-light text-[#1A1A1A]">{transactions.length}</div>
                </div>

                <div className="bg-white border border-gray-100 p-6 rounded-[2rem] shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-emerald-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-400 tracking-wide uppercase">Total Income</span>
                  </div>
                  <div className="text-3xl font-light text-[#1A1A1A]">{formatCurrency(totalIncome)}</div>
                </div>

                <div className="bg-white border border-gray-100 p-6 rounded-[2rem] shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-rose-50 rounded-full flex items-center justify-center">
                      <TrendingDown className="w-5 h-5 text-rose-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-400 tracking-wide uppercase">Total Spending</span>
                  </div>
                  <div className="text-3xl font-light text-[#1A1A1A]">{formatCurrency(totalExpense)}</div>
                </div>

                <div className="bg-white border border-gray-100 p-6 rounded-[2rem] shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
                      <Wallet className="w-5 h-5 text-blue-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-400 tracking-wide uppercase">Net Balance</span>
                  </div>
                  <div className="text-3xl font-light text-[#1A1A1A]">{formatCurrency(netBalance)}</div>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-[2.5rem] overflow-hidden shadow-xl shadow-black/[0.02]">
                <div className="p-8 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <h3 className="text-2xl font-semibold">Transactions</h3>
                    <span className="bg-gray-100 text-gray-500 text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                      {transactions.length} items
                    </span>
                  </div>
                  <div className="flex p-1 bg-gray-100 rounded-xl">
                    <button 
                      onClick={() => setView('table')}
                      className={cn(
                        "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                        view === 'table' ? "bg-white shadow-sm text-[#1A1A1A]" : "text-gray-400 hover:text-gray-600"
                      )}
                    >
                      Table
                    </button>
                    <button 
                      onClick={() => setView('csv')}
                      className={cn(
                        "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                        view === 'csv' ? "bg-white shadow-sm text-[#1A1A1A]" : "text-gray-400 hover:text-gray-600"
                      )}
                    >
                      CSV
                    </button>
                  </div>
                </div>

                <div className="p-0">
                  {view === 'table' ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-gray-50/50">
                            <th className="px-8 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] border-b border-gray-100">Date</th>
                            <th className="px-8 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] border-b border-gray-100">Description</th>
                            <th className="px-8 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] border-b border-gray-100">Category</th>
                            <th className="px-8 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] border-b border-gray-100 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {transactions.map((t, i) => (
                            <motion.tr 
                              key={i}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: i * 0.05 }}
                              className="group hover:bg-gray-50/50 transition-colors"
                            >
                              <td className="px-8 py-5 text-sm font-medium text-gray-500 font-mono whitespace-nowrap">{formatDate(t.date)}</td>
                              <td className="px-8 py-5">
                                <div className="text-sm font-semibold text-[#1A1A1A]">{t.description}</div>
                                {t.notes && <div className="text-xs text-gray-400 mt-1 italic font-light">{t.notes}</div>}
                              </td>
                              <td className="px-8 py-5">
                                <span className={cn(
                                  "inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                                  "bg-gray-100 text-gray-600"
                                )}>
                                  {t.category}
                                </span>
                              </td>
                              <td className={cn(
                                "px-8 py-5 text-sm font-bold text-right tabular-nums",
                                t.amount > 0 ? "text-emerald-600" : "text-[#1A1A1A]"
                              )}>
                                {t.amount > 0 ? '+' : ''}{formatCurrency(t.amount)}
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-8">
                      <pre className="bg-gray-50 p-6 rounded-2xl overflow-x-auto text-xs font-mono text-gray-600 border border-gray-100 leading-relaxed">
                        {csvContent}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Benefits Footer */}
      {!transactions.length && !isProcessing && (
        <footer className="max-w-5xl mx-auto px-4 py-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="space-y-4">
              <div className="w-10 h-10 bg-white shadow-sm flex items-center justify-center rounded-xl">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              </div>
              <h4 className="text-lg font-semibold">100% Privacy</h4>
              <p className="text-gray-400 text-sm leading-relaxed">
                Your data is processed securely and never stored. Analysis happens in real-time.
              </p>
            </div>
            <div className="space-y-4">
              <div className="w-10 h-10 bg-white shadow-sm flex items-center justify-center rounded-xl">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              </div>
              <h4 className="text-lg font-semibold">Intelligent Categorization</h4>
              <p className="text-gray-400 text-sm leading-relaxed">
                Transactions are automatically grouped into meaningful categories like Food, Shopping, and Bills.
              </p>
            </div>
            <div className="space-y-4">
              <div className="w-10 h-10 bg-white shadow-sm flex items-center justify-center rounded-xl">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              </div>
              <h4 className="text-lg font-semibold">Multi-Page Support</h4>
              <p className="text-gray-400 text-sm leading-relaxed">
                Extrtact large statements effortlessly. Our AI handles complex layouts and multiple pages.
              </p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

