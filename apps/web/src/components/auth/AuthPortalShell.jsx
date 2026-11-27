import React from 'react';
import { Activity, ArrowLeft, LockKeyhole, MapPin, Radio, ShieldCheck } from 'lucide-react';

const roleCopy = {
  driver: {
    label: 'Área do condutor',
    eyebrow: 'Mobilidade protegida',
    description: 'Acesso operacional para condutores, motociclistas e ciclistas.',
    accent: 'border-blue-400/40 bg-blue-400/10 text-blue-100',
  },
  passenger: {
    label: 'Área do passageiro',
    eyebrow: 'Protecção em movimento',
    description: 'Acesso seguro para passageiros, pedestres e utilizadores em trânsito.',
    accent: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-100',
  },
};

export default function AuthPortalShell({ role, title, subtitle, children, onBack }) {
  const copy = roleCopy[role] || roleCopy.passenger;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 selection:bg-red-200 selection:text-red-950">
      <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col lg:flex-row">
        <section className="relative overflow-hidden bg-[#0b1b33] px-6 py-8 text-white lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:px-14 lg:py-12">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10 bg-blue-500/10 blur-3xl" />
          <div className="absolute -bottom-48 -left-32 h-96 w-96 rounded-full border border-red-400/10 bg-red-500/10 blur-3xl" />

          <div className="relative z-10">
            <button onClick={onBack} className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white">
              <ArrowLeft className="h-4 w-4" />
              Voltar à escolha de acesso
            </button>

            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-300/30 bg-red-600 shadow-lg shadow-red-950/30">
                <ShieldCheck className="h-8 w-8" strokeWidth={2.2} />
              </div>
              <div>
                <p className="text-2xl font-black tracking-[0.18em]">SUSE<span className="text-red-400">™</span></p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Sistema Unificado de Suporte e Emergência</p>
              </div>
            </div>

            <div className="mt-16 max-w-xl lg:mt-24">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-200">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                Sistema operacional
              </div>
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-red-300">{copy.eyebrow}</p>
              <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl">A segurança começa com acesso confiável.</h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">{copy.description} Entre no portal para acompanhar protecção, comunicação e resposta a ocorrências.</p>
            </div>
          </div>

          <div className="relative z-10 mt-12 hidden grid-cols-3 gap-3 lg:grid">
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <Radio className="h-5 w-5 text-red-300" />
              <p className="mt-3 text-xs font-semibold text-slate-200">Resposta activa</p>
              <p className="mt-1 text-[11px] text-slate-400">Central conectada</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <MapPin className="h-5 w-5 text-blue-300" />
              <p className="mt-3 text-xs font-semibold text-slate-200">Localização</p>
              <p className="mt-1 text-[11px] text-slate-400">Monitorização segura</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <Activity className="h-5 w-5 text-emerald-300" />
              <p className="mt-3 text-xs font-semibold text-slate-200">Disponibilidade</p>
              <p className="mt-1 text-[11px] text-slate-400">24 horas por dia</p>
            </div>
          </div>
        </section>

        <section className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:px-14">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white"><ShieldCheck className="h-6 w-6" /></div>
                <div><p className="font-black tracking-[0.16em] text-slate-900">SUSE<span className="text-red-600">™</span></p><p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Acesso seguro</p></div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" />Online</div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-35px_rgba(15,23,42,0.45)] sm:p-9">
              <div className="mb-8 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">{copy.label}</p>
                  <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>
                </div>
                <div className={`hidden rounded-xl border px-3 py-2 text-center text-[10px] font-bold uppercase tracking-wider sm:block ${copy.accent}`}>
                  <LockKeyhole className="mx-auto mb-1 h-4 w-4 text-slate-500" />
                  Acesso<br />protegido
                </div>
              </div>
              {children}
            </div>

            <div className="mt-6 flex items-center justify-between px-1 text-[11px] font-medium text-slate-400">
              <span>SUSE v1.3.41</span>
              <span>Brasília · DF</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
