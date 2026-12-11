import React, { useState } from 'react';
import { Check, CreditCard, Lock, Unlock } from 'lucide-react';
import { Language, MembershipState, Program } from '../types';
import { getT } from '../i18n';

interface MembershipViewProps {
  membership: MembershipState;
  programs: Program[];
  language: Language;
  onUpdateMembership: (next: MembershipState) => void;
}

export const MembershipView: React.FC<MembershipViewProps> = ({
  membership,
  programs,
  language,
  onUpdateMembership,
}) => {
  const t = getT(language);
  const [cardNumber, setCardNumber] = useState(`•••• •••• •••• ${membership.cardLast4}`);
  const [cardExpiry, setCardExpiry] = useState('09/29');

  const statusLabel =
    membership.status === 'active'
      ? t.membership.activeLabel
      : membership.status === 'paused'
      ? t.membership.pausedLabel
      : membership.status === 'cancelled'
      ? t.membership.cancelledLabel
      : t.membership.inactiveLabel;

  const handleSelectPlan = (planId: 'starter' | 'plus', price: number) => {
    const digits = cardNumber.replace(/\D/g, '');
    const last4 = digits.length >= 4 ? digits.slice(-4) : membership.cardLast4;
    const today = new Date().toISOString().slice(0, 10);

    onUpdateMembership({
      ...membership,
      planId,
      monthlyPrice: price,
      status: 'active',
      cardLast4: last4,
      unlockedBlocks: planId === 'plus' ? programs.length + 2 : Math.max(3, membership.unlockedBlocks),
      billingHistory: [
        {
          id: `inv-${Date.now()}`,
          date: today,
          amount: price,
          description: {
            en: `${planId === 'starter' ? 'Starter' : 'Coaching Plus'} Monthly Membership`,
            es: `Membresía Mensual ${planId === 'starter' ? 'Inicial' : 'Coaching Plus'}`,
          },
          status: 'paid',
        },
        ...membership.billingHistory,
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.membership.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.membership.subtitle}</p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs text-slate-500">{t.membership.currentStatus}</p>
          <p
            className={`text-sm font-bold ${
              membership.status === 'active' ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {statusLabel} · ${membership.monthlyPrice}
            {t.membership.perMonth}
          </p>
        </div>
      </div>

      {/* Plans Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          {
            id: 'starter' as const,
            title: t.membership.starterPlan,
            price: t.membership.starterPrice,
            numPrice: 29,
            desc: t.membership.starterDesc,
          },
          {
            id: 'plus' as const,
            title: t.membership.plusPlan,
            price: t.membership.plusPrice,
            numPrice: 59,
            desc: t.membership.plusDesc,
          },
        ].map((plan) => {
          const isCurrent =
            membership.planId === plan.id && membership.status === 'active';
          return (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl p-6 border flex flex-col justify-between gap-5 ${
                isCurrent ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-xl font-bold text-slate-900">{plan.title}</h2>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                    {plan.price}
                    <span className="text-sm font-normal text-slate-500">
                      {t.membership.perMonth}
                    </span>
                  </p>
                </div>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">{plan.desc}</p>
              </div>

              <button
                type="button"
                onClick={() => handleSelectPlan(plan.id, plan.numPrice)}
                disabled={isCurrent}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                  isCurrent
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isCurrent && <Check className="w-4 h-4" />}
                <span>
                  {isCurrent
                    ? t.membership.activeLabel
                    : membership.status === 'active'
                    ? t.membership.switchPlan
                    : t.membership.activatePlan}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment Management & Training Block Access */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <CreditCard className="w-5 h-5 text-slate-600" />
            <h2 className="text-lg font-bold">{t.membership.paymentMethod}</h2>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.membership.cardNumberLabel}
              </label>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.membership.cardExpiryLabel}
              </label>
              <input
                type="text"
                value={cardExpiry}
                onChange={(e) => setCardExpiry(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm text-slate-900"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {t.membership.nextBilling}: {membership.nextBillingDate}
          </p>

          <div className="pt-2 flex flex-wrap gap-2.5">
            {membership.status === 'active' ? (
              <button
                type="button"
                onClick={() =>
                  onUpdateMembership({ ...membership, status: 'paused' })
                }
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                {t.membership.pauseSub}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onUpdateMembership({ ...membership, status: 'active' })
                }
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                {t.membership.resumeSub}
              </button>
            )}

            {membership.status !== 'cancelled' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateMembership({ ...membership, status: 'cancelled' })
                }
                className="min-h-[44px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-xs sm:text-sm font-semibold text-red-700 hover:bg-red-100 transition-colors"
              >
                {t.membership.cancelSub}
              </button>
            )}
          </div>
        </div>

        {/* Unlocked Training Blocks & Invoices */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              {t.membership.unlockedBlocks}
            </h2>
            <div className="divide-y divide-slate-200">
              {programs.map((prog, idx) => {
                const isOpen = membership.status === 'active';
                return (
                  <div
                    key={prog.id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        {t.membership.blockLabel} 0{idx + 1} · {prog.weeks}w
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        {prog.title[language]}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                        isOpen ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {isOpen ? (
                        <>
                          <Unlock className="w-4 h-4" />
                          <span>{t.membership.unlocked}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          <span>{t.membership.locked}</span>
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              {t.membership.billingHistory}
            </h2>
            <div className="divide-y divide-slate-200">
              {membership.billingHistory.map((inv) => (
                <div
                  key={inv.id}
                  className="py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {inv.description[language]}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      {inv.date}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono tabular-nums font-bold text-slate-900">
                      ${inv.amount}
                    </p>
                    <p className="text-xs text-emerald-700 font-medium">
                      {t.membership.paidLabel}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
