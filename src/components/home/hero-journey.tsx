"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./hero-journey.css";

/**
 * Scroll-driven hero: "walk down the furrow, watch the sale get authorised".
 *
 *  1 dawn          2 register         3 review
 *  4 approved (certificate rises, seal stamps)       5 verify
 *
 * Everything an editor may want to change lives in CONTENT below.
 * No claims, figures or product facts appear here — only how the process works.
 */
const CONTENT = {
  company: "Gurupreet Agrotech Private Limited",
  beats: [
    {
      eyebrow: "Authorized product sales",
      title: "Every sale, approved before it happens.",
      text: "Register your business, submit each proposed sale, and sell with the company's written authorization.",
      actions: [
        { href: "/register", label: "Create an account", solid: true },
        { href: "/login", label: "Sign in", solid: false },
      ],
    },
    {
      eyebrow: "01 · Register and request",
      title: "Pick a product. Enter the sale.",
      text: "Choose from the official catalogue, add the buyer, quantity and price, and attach your bill or quotation.",
    },
    {
      eyebrow: "02 · Company review",
      title: "We review every request.",
      text: "The company approves, rejects, or asks for more information. You can follow each step in your dashboard.",
    },
    {
      eyebrow: "03 · Authorized",
      title: "Approved, and on the record.",
      text: "An approved request becomes a certificate with a unique number and a QR code. No approval, no certificate.",
    },
    {
      eyebrow: "04 · Verify",
      title: "Anyone can check it.",
      text: "Scan the code or enter the number on the verification page. It confirms validity without revealing private details.",
      actions: [
        { href: "/register", label: "Get started", solid: true },
        { href: "/verify", label: "Verify an authorization", solid: false },
      ],
    },
  ],
  certificate: {
    band: "Authorization certificate",
    title: "Certificate of Authorization",
    rows: [
      ["Authorization no.", "GA-AUTH-2026-······"],
      ["Product", "From the catalogue"],
      ["Approved by", "The company"],
      ["Verification", "QR code + number"],
    ],
    sample: "Illustration only — not a real certificate",
  },
  // Beat windows along the scroll (0..1). They overlap at the edges so every
  // beat has a hold, and each contains its reduced-motion snap point.
  windows: [[0, 0.2], [0.2, 0.45], [0.45, 0.62], [0.62, 0.84], [0.84, 1]] as [number, number][],
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const EDGE = 0.035;

export function HeroJourney() {
  const wrapperRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [enhanced, setEnhanced] = useState(false);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    if (!wrapper || !stage) return;
    setEnhanced(true);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const beats = Array.from(stage.querySelectorAll<HTMLElement>("[data-beat]"));
    const rail = Array.from(stage.querySelectorAll<HTMLElement>("[data-rail]"));
    const cert = stage.querySelector<HTMLElement>("[data-cert]");
    const BEATS = CONTENT.beats.length;

    let progress = 0, last = 0, visible = false, running = false, fresh = true, raf = 0;
    let intro = reduced.matches ? 1 : 0;
    const introStart = performance.now();
    let px = 0, targetPx = 0;

    const render = (p: number) => {
      const set = (k: string, v: number | string) => stage.style.setProperty(k, String(v));
      set("--p", p.toFixed(4));
      set("--sun", seg(p, 0, 0.7).toFixed(4));
      set("--day", seg(p, 0.1, 0.7).toFixed(4));
      set("--walk", (p * 2600).toFixed(1));
      const c = seg(p, 0.5, 0.66);
      set("--cert", (1 - Math.pow(1 - c, 3)).toFixed(4));
      set("--seal", (1 - Math.pow(1 - seg(p, 0.66, 0.73), 3)).toFixed(4));
      set("--intro", intro.toFixed(3));
      set("--px", px.toFixed(3));
      cert?.setAttribute("data-on", String(c > 0));

      let active = 0;
      beats.forEach((el, i) => {
        const [a, b] = CONTENT.windows[i];
        const isFirst = i === 0, isLast = i === BEATS - 1;
        const vin = isFirst ? 1 : seg(p, a - EDGE, a + EDGE);
        const vout = isLast ? 0 : seg(p, b - EDGE, b + EDGE);
        el.style.setProperty("--in", vin.toFixed(3));
        el.style.setProperty("--out", vout.toFixed(3));
        const on = vin > 0 && vout < 1;
        el.setAttribute("data-on", String(on));
        if (p >= a - 1e-6 && p < b + 1e-6) active = i;
      });
      rail.forEach((el, i) => el.setAttribute("data-on", String(i === active)));
    };

    function frame(now: number) {
      if (!visible) { running = false; return; }
      const r = wrapper!.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const target = clamp(-r.top / span);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (reduced.matches) progress = Math.round(target * (BEATS - 1)) / (BEATS - 1);
      else if (fresh) progress = target;
      else progress += (target - progress) * (1 - Math.exp(-6 * dt));
      if (!reduced.matches && intro < 1) intro = clamp((now - introStart) / 1300);
      px += (targetPx - px) * (1 - Math.exp(-5 * dt));
      fresh = false;
      render(progress);
      raf = requestAnimationFrame(frame);
    }

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !running) {
        running = fresh = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    watcher.observe(wrapper);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "touch" || reduced.matches) return;
      targetPx = (e.clientX / window.innerWidth - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    render(0);

    return () => {
      watcher.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <section ref={wrapperRef} className="jr-wrapper" data-enhanced={enhanced} aria-label={`${CONTENT.company} — how authorized sales work`}>
      <div ref={stageRef} className="jr-stage">
        <div className="jr-sky" aria-hidden />
        <div className="jr-sun" aria-hidden />
        <svg className="jr-hills jr-hills--far" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden><path d="M0 200V120C140 70 260 60 380 95s240 40 380-5 270-40 440 10V200Z" /></svg>
        <svg className="jr-hills jr-hills--mid" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden><path d="M0 200V110C120 140 230 130 350 90s250-30 400 10 280 50 450 0V200Z" /></svg>
        <svg className="jr-hills jr-hills--near" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden><path d="M0 200V90C170 40 300 60 440 100s290 20 430-20 220-20 330 20V200Z" /></svg>
        <div className="jr-ground" aria-hidden><div className="jr-plane" /></div>
        <div className="jr-haze" aria-hidden />
        <div className="jr-shade" aria-hidden />
        <div className="jr-scrim" aria-hidden />

        <div className="jr-cert" data-cert aria-hidden>
          <div className="jr-cert__band"><b>{CONTENT.company.toUpperCase()}</b><span>{CONTENT.certificate.band}</span></div>
          <div className="jr-cert__body">
            <div className="jr-cert__title">{CONTENT.certificate.title}</div>
            <div style={{ marginTop: "0.6rem" }}>
              {CONTENT.certificate.rows.map(([k, v]) => (
                <div className="jr-cert__row" key={k}><i>{k}</i><span>{v}</span></div>
              ))}
            </div>
            <div className="jr-cert__sample">{CONTENT.certificate.sample}</div>
          </div>
          <svg className="jr-seal" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="#1d402d" /><circle cx="50" cy="50" r="40" fill="none" stroke="#8bb24a" strokeWidth="2" strokeDasharray="3 3" />
            <circle cx="50" cy="50" r="30" fill="#2f6444" />
            <path d="M36 51l10 10 19-21" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div className="jr-copy">
          {CONTENT.beats.map((b, i) => (
            <div key={b.title} className="jr-beat" data-beat data-on={i === 0}>
              <p className="jr-eyebrow">{i === 0 ? CONTENT.company : b.eyebrow}</p>
              {i === 0 ? <h1 className="jr-title">{b.title}</h1> : <h2 className="jr-title jr-title--sm">{b.title}</h2>}
              <p className="jr-sub">{b.text}</p>
              {"actions" in b && b.actions && (
                <div className="jr-actions">
                  {b.actions.map((a) => (
                    <Link key={a.href} href={a.href} className={`jr-btn ${a.solid ? "jr-btn--solid" : "jr-btn--ghost"}`}>{a.label}</Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="jr-rail" aria-hidden>{CONTENT.beats.map((b) => <i key={b.title} data-rail />)}</div>
        <div className="jr-cue" aria-hidden>Scroll</div>
      </div>
    </section>
  );
}
