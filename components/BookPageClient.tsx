'use client';
import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BookingFormCard, type PickedSelection } from '@/components/BookingFormCard';
import { VORQIVA_CONFIG, type TierId, type SampleSite } from '@/lib/vorqiva-config';
import { calculateSavings, formatCurrency } from '@/lib/vorqiva-logic';

function makeSelection(tier: TierId, site: SampleSite): PickedSelection {
  const t = VORQIVA_CONFIG.tiers[tier];
  const number = VORQIVA_CONFIG.sites.filter(s => s.tier === tier && !s.locked).findIndex(s => s.id === site.id) + 1;
  return { kind: 'design', slotId: site.id, tier, designNumber: number, label: t.label + ' · ' + site.name,
    price: formatCurrency(t.salePrice), regularPrice: formatCurrency(t.regularPrice),
    savings: calculateSavings(t.regularPrice, t.salePrice), site };
}
function BookingContent() {
  const params = useSearchParams();
  const rawTier = params.get('tier');
  const initialTier: TierId = rawTier === 'value' || rawTier === 'top' ? rawTier : 'budget';
  const initialSite = VORQIVA_CONFIG.sites.find(s => s.id === params.get('sample') && s.tier === initialTier && !s.locked);
  const [tier, setTier] = useState<TierId>(initialTier);
  const [selection, setSelection] = useState<PickedSelection | null>(() => rawTier === 'custom'
    ? { kind: 'custom', label: 'Custom professional package', price: 'custom quote' }
    : initialSite ? makeSelection(initialTier, initialSite) : null);
  const [step, setStep] = useState(0);
  const sites = VORQIVA_CONFIG.sites.filter(s => s.tier === tier && !s.locked).slice(0, 5);
  const t = VORQIVA_CONFIG.tiers[tier];
  const custom = selection?.kind === 'custom';
  function changeTier(id: TierId) { setTier(id); setSelection(null); }
  function reset() { setSelection(null); setStep(0); }
  function navigate(n: number) { setStep(n); if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' }); }
  return <div className="vq-book">
    <section className="vq-hero"><div className="vq-wrap vq-hero-inner">
      <div className="vq-kicker">VORQIVA · Website booking</div>
      <h1>Book your website demo</h1>
      <p>Choose your package and design, then find a time to talk through your new website.</p>
      <div className="vq-tag">◷ &nbsp;15-minute walkthrough</div>
    </div></section>
    <main className="vq-wrap">
      <div className="vq-steps" aria-label="Booking progress">
        {['Choose package','Booking details','Review'].map((s,i) => <React.Fragment key={s}>
          {i > 0 ? <span className="vq-line" /> : null}
          <div className={'vq-step ' + (i === step ? 'vq-current' : i < step ? 'vq-done' : '')} aria-current={i === step ? 'step' : undefined}>
            <span className="vq-num">{i < step ? '✓' : i + 1}</span>{s}
          </div>
        </React.Fragment>)}
      </div>
      <div className="vq-layout">
        <div>
          {step === 0 ? <section className="vq-panel">
            <div className="vq-kicker">Step 01</div><h2>Choose your package</h2>
            <p className="vq-muted">Select the level that fits your business, then pick a design.</p>
            <div className="vq-tiers">{VORQIVA_CONFIG.tierOrder.map(id => {
              const item = VORQIVA_CONFIG.tiers[id];
              return <button key={id} type="button" aria-pressed={tier === id && !custom} onClick={() => changeTier(id)}
                className={'vq-tier ' + (tier === id && !custom ? 'vq-selected' : '')}>
                <span className="vq-radio" /><span className="vq-info"><strong>{item.label}</strong><small>{item.summary}</small></span>
                <span className="vq-price">{formatCurrency(item.salePrice)}</span>
              </button>;
            })}</div>
            <hr className="vq-divider" />
            <div className="vq-head"><h3 className="font-bold text-lg">Available designs</h3><span className="vq-count">{sites.length} open</span></div>
            <div className="vq-designs">{sites.map(site => {
              const selected = selection?.kind === 'design' && selection.site?.id === site.id;
              return <button key={site.id} type="button" aria-pressed={selected} onClick={() => setSelection(makeSelection(tier, site))}
                className={'vq-design ' + (selected ? 'vq-selected' : '')}>
                <span className="vq-thumb"><img src={'/sample-thumbnails/' + site.id + '.jpg'} alt="" loading="lazy" /></span>
                <span className="vq-design-name">{site.name}</span>
              </button>;
            })}</div>
            <div className="vq-actions">
              <button type="button" className={'vq-secondary ' + (custom ? 'vq-selected' : '')} onClick={() => setSelection({ kind:'custom', label:'Custom professional package', price:'custom quote' })}>Custom package</button>
              <button type="button" className="vq-primary" disabled={!selection} onClick={() => navigate(1)}>Continue →</button>
            </div>
          </section> : <div>
            {step === 1 ? <div className="vq-formtop"><div className="vq-kicker">Step 02</div><h2 className="text-2xl font-bold">Booking details</h2></div> : null}
            {step === 1 && selection?.kind === 'design' && selection.site ? (
              <section className="mb-5 overflow-hidden rounded-[19px] border border-[#dce2ed] bg-white shadow-sm" aria-label="Live design preview">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                  <div className="min-w-0">
                    <div className="vq-kicker">Your selected design</div>
                    <h3 className="mt-1 text-lg font-bold text-[#172039]">{selection.site.name}</h3>
                    <p className="mt-1 text-sm text-[#647086]">
                      {VORQIVA_CONFIG.tiers[selection.tier].label} · <strong className="text-[#172039]">{selection.price}</strong>
                      {selection.regularPrice ? <span className="ml-2 line-through">{selection.regularPrice}</span> : null}
                      {selection.savings ? <span className="ml-2 font-semibold text-[#218354]">Save ${selection.savings}</span> : null}
                    </p>
                  </div>
                  <a href={selection.site.url} target="_blank" rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[11px] bg-[#315cf5] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#2449d9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315cf5]">
                    Open live website <span aria-hidden="true">↗</span>
                  </a>
                </div>
                <iframe key={selection.site.id} src={selection.site.url} title={selection.site.name + ' live website preview'}
                  className="block h-[360px] w-full border-0 border-t border-[#dce2ed] bg-[#f5f6fa] sm:h-[440px]"
                  referrerPolicy="strict-origin-when-cross-origin" />
                <p className="px-4 py-2 text-xs text-[#647086] sm:px-5">Interactive website preview. If the site does not load here, use Open live website.</p>
              </section>
            ) : null}
            <BookingFormCard selection={selection} hideSelectionDetails={selection?.kind === 'design'} enableReview onReviewChange={reviewing => navigate(reviewing ? 2 : 1)} onResetSelection={reset} />
            {step === 1 ? <div className="vq-actions"><button type="button" className="vq-secondary" onClick={() => navigate(0)}>← Change package</button></div> : null}
          </div>}
        </div>
        <aside className="vq-panel vq-summary">
          <div className="vq-art" aria-hidden="true"><div className="vq-browser"><div className="vq-bar"><i/><i/><i/></div><div className="vq-artbody"><div className="vq-artlines"><b/><b/><b/></div><div className="vq-artbox"/></div></div></div>
          <div className="vq-kicker">Your booking</div><h2>Package summary</h2>
          <div className="vq-row"><span>Package</span><strong>{custom ? 'Custom package' : t.label}</strong></div>
          <div className="vq-row"><span>Design</span><strong>{custom ? 'Custom' : selection?.kind === 'design' ? selection.site?.name : 'Not selected'}</strong></div>
          <div className="vq-row"><span>Care plan</span><strong>{custom ? 'To be quoted' : t.carePlan.split(' — ')[0].replace('Includes ', '')}</strong></div>
          <hr className="vq-divider" /><div className="vq-row"><span>Website price</span><strong className="vq-total">{custom ? 'Quote' : formatCurrency(t.salePrice)}</strong></div>
          <hr className="vq-divider" /><h3 className="font-bold text-lg">Included with your site</h3>
          <ul className="vq-benefits">{['Mobile-ready website','Hosting and SSL','Design tailored to your business'].map(s => <li key={s}><span className="vq-check">✓</span>{s}</li>)}</ul>
          <div className="vq-note">Review your selection before booking your walkthrough.</div>
        </aside>
      </div>
      <footer className="vq-bottom"><span>© VORQIVA · Think Digital. Grow Bigger.</span><a href="/contact">Contact us</a></footer>
    </main>
    <style dangerouslySetInnerHTML={{__html: CSS + PREVIEW_CSS}} />
  </div>;
}
function BookingHeader() {
  return <header className="vq-nav">
    <div className="vq-wrap vq-nav-inner">
      <a href="/" className="vq-wordmark"><span className="vq-mark">V</span> VORQIVA</a>
      <nav aria-label="Primary" className="vq-nav-links">
        {[['Home','/'],['Packages','/packages'],['Samples','/samples'],['Bookings','/bookings'],['Contact','/contact']].map(([label,href]) =>
          <a key={href} href={href}>{label}</a>)}
      </nav>
      <a href="/book" className="vq-nav-cta" aria-current="page">Book demo ↗</a>
    </div>
  </header>;
}
export function BookPageClient({ seed }: { seed: number }) {
  return <div className="vq-shell"><BookingHeader /><Suspense fallback={<div className="py-20 text-center">Loading booking page...</div>}><BookingContent /></Suspense></div>;
}
const CSS = "\n.vq-book{background:#f5f6fa;color:#172039;min-height:80vh}.vq-wrap{max-width:1200px;margin:auto;padding:0 32px}.vq-hero{color:white;background:radial-gradient(ellipse at 85% 10%,#294b98 0%,transparent 48%),#101b34;position:relative;overflow:hidden}.vq-hero:after{content:\"\";position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(#ffffff08 1px,transparent 1px),linear-gradient(90deg,#ffffff08 1px,transparent 1px);background-size:36px 36px;mask-image:linear-gradient(90deg,transparent 25%,black)}.vq-hero-inner{position:relative;z-index:1;padding-top:39px;padding-bottom:43px}.vq-kicker{font-size:11px;letter-spacing:.15em;text-transform:uppercase;font-weight:750;color:#315cf5}.vq-hero .vq-kicker{color:#a9beff}.vq-hero h1{font-size:clamp(34px,4.2vw,58px);line-height:1.08;letter-spacing:-.055em;margin:12px 0 10px;font-weight:760}.vq-hero p{color:#c1cce3;margin:0;font-size:17px;max-width:650px}.vq-tag{display:inline-flex;gap:8px;align-items:center;margin-top:19px;border:1px solid #ffffff30;background:#ffffff0c;border-radius:30px;padding:5px 12px;color:#dce5fa;font-size:12px;font-weight:600}.vq-steps{display:flex;align-items:center;gap:14px;margin:24px 0}.vq-step{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:650;color:#69748a;white-space:nowrap}.vq-num{width:29px;height:29px;display:grid;place-items:center;border-radius:50%;border:1px solid #d5dce9;background:white;font-size:12px}.vq-current{color:#234ee1}.vq-current .vq-num,.vq-done .vq-num{background:#315cf5;color:white;border-color:#315cf5}.vq-line{height:1px;background:#d7deeb;flex:1}.vq-layout{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(265px,.8fr);gap:24px;align-items:start}.vq-panel,.vq-layout #form{background:white;border:1px solid #e0e5ef;border-radius:19px;padding:24px;box-shadow:0 3px 12px #15244306}.vq-panel h2{font-size:25px;letter-spacing:-.035em;line-height:1.2;margin:5px 0;font-weight:750}.vq-muted{color:#647086;font-size:14px;margin:5px 0 18px}.vq-tiers{display:grid;gap:10px}.vq-tier{width:100%;text-align:left;background:white;border:1px solid #dce2ed;border-radius:13px;padding:15px;display:flex;align-items:center;gap:12px;color:inherit}.vq-selected{border-color:#315cf5!important;background:#f1f4ff!important;box-shadow:0 0 0 1px #315cf5}.vq-radio{border:1.5px solid #b9c3d5;border-radius:50%;width:19px;height:19px;flex:none;display:grid;place-items:center}.vq-selected .vq-radio{border-color:#315cf5}.vq-selected .vq-radio:after{content:\"\";width:9px;height:9px;background:#315cf5;border-radius:50%}.vq-info{flex:1}.vq-info strong,.vq-info small{display:block}.vq-info small{color:#647086;font-size:12px;margin-top:2px}.vq-price{font-weight:780;font-size:22px;letter-spacing:-.04em}.vq-divider{border:0;border-top:1px solid #e4e8f1;margin:23px 0}.vq-designs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:13px}.vq-design{padding:0;text-align:left;background:white;color:inherit;border:1px solid #dce2ed;border-radius:11px;overflow:hidden}.vq-thumb{height:80px;background:#1b2835;display:block}.vq-thumb img{width:100%;height:100%;object-fit:cover;object-position:top}.vq-design-name{padding:9px 8px;font-size:12px;font-weight:650;display:block}.vq-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.vq-count{font-size:11px;font-weight:650;color:#326648;background:#e8f7ed;border-radius:20px;padding:4px 9px}.vq-actions{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:20px}.vq-primary,.vq-secondary{border-radius:11px;padding:12px 19px;font-weight:700}.vq-primary{background:#315cf5;color:white;border:0}.vq-primary:disabled{opacity:.55;cursor:not-allowed}.vq-secondary{background:white;border:1px solid #dce2ed;color:#24314b}.vq-summary{position:sticky;top:85px}.vq-art{height:145px;border-radius:13px;background:radial-gradient(ellipse at 80% 20%,#4779ff,#152852 72%);padding:19px;overflow:hidden;margin-bottom:18px}.vq-browser{border:1px solid #ffffff45;border-radius:9px;background:#182747;box-shadow:0 10px 24px #07132d60;height:133px;transform:rotate(-4deg) translateY(5px);padding:9px}.vq-bar{display:flex;gap:4px;border-bottom:1px solid #ffffff20;padding-bottom:7px}.vq-bar i{width:5px;height:5px;background:#a9bcf8;border-radius:50%}.vq-artbody{display:flex;gap:12px;padding:11px 3px}.vq-artlines{flex:1}.vq-artlines b{display:block;height:6px;border-radius:3px;background:#e2eaff;margin-bottom:5px}.vq-artlines b:nth-child(2){width:75%}.vq-artlines b:nth-child(3){width:40%;background:#6791ff;margin-top:12px}.vq-artbox{width:38%;height:49px;border-radius:5px;background:linear-gradient(135deg,#93b2ff,#436bea)}.vq-row{display:flex;justify-content:space-between;gap:10px;margin:10px 0;font-size:13px;color:#657087}.vq-row strong{color:#172039;text-align:right}.vq-total{font-size:24px;font-weight:780}.vq-benefits{list-style:none;padding:0;margin:12px 0 0;color:#536078;font-size:13px}.vq-benefits li{margin:9px 0;display:flex;gap:9px}.vq-check{color:#218354;font-weight:800}.vq-note{font-size:12px;color:#647086;background:#f1f4fb;padding:11px;border-radius:9px;margin-top:16px}.vq-bottom{padding:30px 0;color:#67738a;font-size:12px}.vq-layout #form{box-shadow:0 3px 12px #15244306}.vq-formtop{margin-bottom:12px}\n@media(max-width:850px){.vq-layout{grid-template-columns:1fr}.vq-summary{position:static}.vq-wrap{padding:0 20px}.vq-designs{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:480px){.vq-wrap{padding:0 14px}.vq-panel,.vq-layout #form{padding:16px}.vq-steps{gap:6px}.vq-step{font-size:11px;gap:5px}.vq-num{width:23px;height:23px}.vq-designs{grid-template-columns:repeat(2,minmax(0,1fr))}.vq-hero-inner{padding-top:25px;padding-bottom:28px}.vq-price{font-size:18px}}\n";

const PREVIEW_CSS = "\n.vq-shell{font-family:Inter,system-ui,-apple-system,\"Segoe UI\",sans-serif;background:#f5f6fa;color:#172039;min-height:100vh}\n.vq-nav{background:white;border-bottom:1px solid #e2e6ef}\n.vq-nav-inner{height:72px;display:flex;align-items:center;justify-content:space-between;gap:24px}\n.vq-wordmark{font-weight:850;letter-spacing:.13em;font-size:20px;display:flex;align-items:center;gap:10px;color:#172039;text-decoration:none}\n.vq-mark{width:32px;height:32px;background:#315cf5;border-radius:9px;display:grid;place-items:center;color:white;font-size:23px;letter-spacing:0}\n.vq-nav-links{display:flex;gap:25px;color:#566178;font-size:14px;font-weight:600}\n.vq-nav-links a:hover{color:#315cf5}\n.vq-nav-cta{border:1px solid #dce2ed;background:white;border-radius:10px;padding:9px 15px;font-weight:650;color:#24314b;font-size:14px}\n.vq-bottom{display:flex;justify-content:space-between;gap:12px;padding:30px 0}\n.vq-designs{grid-template-columns:repeat(3,minmax(0,1fr))}\n@media(min-width:1050px){.vq-designs{grid-template-columns:repeat(5,minmax(0,1fr))}.vq-thumb{height:90px}}\n@media(max-width:850px){.vq-nav-links{display:none}.vq-nav-inner{height:62px}.vq-designs{grid-template-columns:repeat(3,minmax(0,1fr))}}\n@media(max-width:480px){.vq-designs{grid-template-columns:repeat(2,minmax(0,1fr))}.vq-bottom{flex-direction:column}}\n";
