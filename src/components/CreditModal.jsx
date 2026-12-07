import React, { useState, useEffect } from 'react';
import {
  X,
  Coins,
  PlusCircle,
  ArrowUpRight,
  ArrowDownLeft,
  History,
  Calculator,
  RotateCcw,
  SlidersHorizontal
} from 'lucide-react';

export default function CreditModal({
  isOpen,
  onClose,
  creditData,
  onAddCredits,
  onSetCreditsBalance,
  tokenCost = 3,
  activeClientsCount,
  monthlyRevenue
}) {
  const [customAmount, setCustomAmount] = useState(200);
  const [targetBalance, setTargetBalance] = useState('');
  const [balanceNote, setBalanceNote] = useState('');
  const [txFilter, setTxFilter] = useState('all'); // 'all' | 'usage' | 'purchase' | 'other'

  const currentBalance = Number(creditData.creditsBalance) || 0;

  useEffect(() => {
    if (isOpen) {
      setTargetBalance(String(currentBalance));
      setBalanceNote('');
    }
  }, [isOpen, currentBalance]);

  if (!isOpen) return null;

  const unitCost = Number(tokenCost) || Number(creditData.creditCostUnit) || 3.0;

  // Ordina lo storico in modo deterministico: prima quelle con timestamp (più recente -> più vecchia), poi quelle storiche (ordine inverso)
  const rawHistory = Array.isArray(creditData.history) ? creditData.history : [];
  const sortedHistory = [...rawHistory]
    .map((tx, idx) => ({ ...tx, _idx: idx }))
    .sort((a, b) => {
      const tA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      if (tA !== tB) return tB - tA;
      return b._idx - a._idx;
    });

  const usageCount = sortedHistory.filter(t => t.type === 'usage').length;
  const purchaseCount = sortedHistory.filter(t => t.type === 'purchase').length;
  const otherCount = sortedHistory.filter(t => t.type !== 'usage' && t.type !== 'purchase').length;

  const filteredHistory = sortedHistory.filter((tx) => {
    if (txFilter === 'usage') return tx.type === 'usage';
    if (txFilter === 'purchase') return tx.type === 'purchase';
    if (txFilter === 'other') return tx.type !== 'usage' && tx.type !== 'purchase';
    return true;
  });

  const handleQuickAdd200 = () => {
    onAddCredits(200, 200 * unitCost, "Ricarica rapida pacchetto 200 crediti");
  };

  const handleCustomAdd = (e) => {
    e.preventDefault();
    const qty = parseInt(customAmount, 10);
    if (!qty || qty <= 0) return;
    onAddCredits(qty, qty * unitCost, `Ricarica personalizzata +${qty} crediti`);
    setCustomAmount(200);
  };

  const handleReconcileBalance = async (e) => {
    e.preventDefault();
    const parsed = parseInt(targetBalance, 10);
    if (isNaN(parsed) || parsed < 0 || !onSetCreditsBalance) return;
    await onSetCreditsBalance(parsed, balanceNote.trim());
    setBalanceNote('');
  };

  // Statistiche cumulative
  const totalPurchased = rawHistory
    .filter(t => t.type === 'purchase')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const totalSpent = rawHistory
    .filter(t => t.type === 'purchase')
    .reduce((sum, t) => sum + (Number(t.cost) || 0), 0);

  const totalUsageCredits = rawHistory
    .filter(t => t.type === 'usage')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#111726] border border-[#1f2a45] rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1f2a45] flex items-center justify-between bg-[#0e1320]">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#00ff9d]" />
            <h2 className="font-mono font-bold text-white text-base">
              Gestione Saldo Crediti (Admin)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-5">

          {/* Big Balance Showcase */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-[#0c1322] to-[#121c33] border border-[#1f2d4d] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase text-slate-400 tracking-wider">
                Crediti Disponibili
              </div>
              <div className="text-4xl font-mono font-extrabold text-[#00ff9d] mt-1 flex items-baseline gap-2">
                <span>{currentBalance}</span>
                <span className="text-sm font-normal text-slate-400">CR (valore: {(currentBalance * unitCost).toFixed(2)}€)</span>
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Costo per credito: <span className="text-white font-mono">{unitCost.toFixed(2).replace('.', ',')} €</span>
              </div>
            </div>

            {/* Quick 200 credits button */}
            <button
              type="button"
              onClick={handleQuickAdd200}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#00ff9d] hover:bg-[#00dd87] text-black font-mono font-bold text-sm transition-all shadow-[0_0_20px_rgba(0,255,157,0.3)] hover:scale-105"
            >
              +200 Crediti ({Math.round(200 * unitCost)}€)
            </button>
          </div>

          {/* Custom Recharge Form */}
          <div className="p-4 rounded-xl bg-[#0a0d14] border border-[#1b253b] space-y-2">
            <div className="text-xs font-mono uppercase text-slate-400 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#00f0ff]" />
              <span>Ricarica Personalizzata</span>
            </div>

            <form onSubmit={handleCustomAdd} className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Quantità crediti"
                  className="w-full bg-[#111726] border border-[#1f2a45] focus:border-[#00f0ff] rounded-lg px-3 py-2 text-white font-mono text-sm outline-none"
                />
                <span className="absolute right-3 top-2 text-xs font-mono text-slate-400">
                  = {((Number(customAmount) || 0) * unitCost).toFixed(2)} €
                </span>
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#162035] hover:bg-[#1f2d4a] border border-[#00f0ff]/50 text-[#00f0ff] font-mono text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Aggiungi</span>
              </button>
            </form>
          </div>

          {/* Allinea Saldo Reale (Senza Registrare Acquisto) */}
          {onSetCreditsBalance && (
            <div className="p-4 rounded-xl bg-[#0a0d14] border border-[#ffb700]/30 space-y-2">
              <div className="text-xs font-mono uppercase text-[#ffb700] flex items-center gap-1.5 font-bold">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Allinea Saldo Reale (Senza Registrare Acquisto)</span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Imposta esattamente il saldo crediti visibile sul pannello IPTV senza alterare il totale degli acquisti.
              </p>
              <form onSubmit={handleReconcileBalance} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={targetBalance}
                  onChange={(e) => setTargetBalance(e.target.value)}
                  placeholder="Saldo reale (es. 160)"
                  className="w-full sm:w-32 bg-[#111726] border border-[#1f2a45] focus:border-[#ffb700] rounded-lg px-3 py-2 text-white font-mono text-sm font-bold outline-none"
                />
                <input
                  type="text"
                  value={balanceNote}
                  onChange={(e) => setBalanceNote(e.target.value)}
                  placeholder="Nota opzionale (es. verifica pannello)"
                  className="flex-1 bg-[#111726] border border-[#1f2a45] focus:border-[#ffb700] rounded-lg px-3 py-2 text-white font-mono text-xs outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#ffb700]/15 hover:bg-[#ffb700] border border-[#ffb700]/50 text-[#ffb700] hover:text-black font-mono text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                >
                  Imposta Saldo
                </button>
              </form>
            </div>
          )}

          {/* Performance & Revenue summary */}
          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3 rounded-lg bg-[#0e1424] border border-[#1b253b]">
              <div className="text-slate-500 uppercase">Totale Crediti Acquistati</div>
              <div className="text-lg font-bold text-white mt-0.5">{totalPurchased} CR</div>
              <div className="text-slate-400 text-[10px]">
                Spesa: € {totalSpent.toFixed(2)} • Rinnovi reg.: -{totalUsageCredits} CR
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#0e1424] border border-[#1b253b]">
              <div className="text-slate-500 uppercase">Incasso Mensile Clienti</div>
              <div className="text-lg font-bold text-[#00f0ff] mt-0.5">€ {monthlyRevenue.toFixed(2)}</div>
              <div className="text-slate-400 text-[10px]">Su {activeClientsCount} utenze attive</div>
            </div>
          </div>

          {/* Transaction History */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-mono uppercase text-slate-400 flex items-center gap-1.5">
                <History className="w-4 h-4 text-slate-400" />
                <span>Storico Transazioni ({sortedHistory.length})</span>
              </div>

              <div className="flex items-center gap-1 flex-wrap text-[10px] font-mono">
                {[
                  { id: 'all', label: `Tutte (${sortedHistory.length})` },
                  { id: 'usage', label: `Rinnovi/Usi (${usageCount})` },
                  { id: 'purchase', label: `Acquisti (${purchaseCount})` },
                  { id: 'other', label: `Rettifiche/Rimborsi (${otherCount})` }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTxFilter(f.id)}
                    className={`px-2 py-1 rounded-lg border transition-colors ${
                      txFilter === f.id
                        ? 'bg-[#00f0ff]/20 border-[#00f0ff]/50 text-[#00f0ff] font-bold'
                        : 'bg-[#0a0d14] border-[#1b253b] text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {filteredHistory.length === 0 ? (
                <div className="text-center py-4 text-xs font-mono text-slate-500">
                  Nessuna transazione in questa categoria
                </div>
              ) : (
                filteredHistory.map((tx) => {
                  const isPurchase = tx.type === 'purchase';
                  const isUsage = tx.type === 'usage';
                  const isRefund = tx.type === 'refund';
                  const isAdjustment = tx.type === 'adjustment';
                  const adjDelta = tx.delta !== undefined ? Number(tx.delta) : Number(tx.amount) || 0;

                  const iconWrapClass = isPurchase
                    ? 'bg-[#00ff9d]/10 text-[#00ff9d]'
                    : isUsage
                    ? 'bg-[#ff3366]/10 text-[#ff3366]'
                    : isRefund
                    ? 'bg-[#00f0ff]/10 text-[#00f0ff]'
                    : 'bg-[#ffb700]/10 text-[#ffb700]';

                  const amountColorClass = isPurchase
                    ? 'text-[#00ff9d]'
                    : isUsage
                    ? 'text-[#ff3366]'
                    : isRefund
                    ? 'text-[#00f0ff]'
                    : 'text-[#ffb700]';

                  const formattedAmount = isPurchase || isRefund
                    ? `+${tx.amount}`
                    : isUsage
                    ? `-${tx.amount}`
                    : `${adjDelta >= 0 ? '+' : ''}${adjDelta}`;

                  return (
                    <div
                      key={tx.id || `tx-${tx._idx}`}
                      className="p-2.5 rounded-lg bg-[#0a0d14] border border-[#182236] flex items-center justify-between gap-2 text-xs font-mono"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`w-6 h-6 rounded flex items-center justify-center flex-shrink-0 ${iconWrapClass}`}>
                          {isPurchase && <ArrowDownLeft className="w-3.5 h-3.5" />}
                          {isUsage && <ArrowUpRight className="w-3.5 h-3.5" />}
                          {isRefund && <RotateCcw className="w-3.5 h-3.5" />}
                          {isAdjustment && <SlidersHorizontal className="w-3.5 h-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-slate-200 font-semibold truncate" title={tx.description}>
                            {tx.description}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {tx.timestamp ? new Date(tx.timestamp).toLocaleString('it-IT') : 'Storico iniziale'}
                          </div>
                        </div>
                      </div>

                      <div className={`text-right font-bold flex-shrink-0 ${amountColorClass}`}>
                        {formattedAmount} CR
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#1f2a45] bg-[#0e1320] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#151c2e] text-slate-300 hover:text-white font-mono text-xs"
          >
            Chiudi
          </button>
        </div>

      </div>
    </div>
  );
}
