import { Dial } from "@/components/Dial";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ArrowDown, MapPin, Clock3, ShieldCheck, Wrench, Droplet, Disc3, Zap, Plus } from "lucide-react";
import { ChatWidget } from "@/components/ChatWidget";

const services = [
  { icon: Wrench, name: "General service", detail: "Safety inspection, air filter cleaning and chain lubrication." },
  { icon: Droplet, name: "Oil change", detail: "Fresh engine oil and a check of the drain plug and gasket." },
  { icon: Disc3, name: "Brakes & clutch", detail: "Brake pad replacement, caliper cleaning and clutch adjustment." },
  { icon: Zap, name: "Engine & electrical", detail: "Starting issues, spark plugs, battery and wiring checks." },
];

const questions = [
  ["Which brands do you service?", "We work on bikes and scooters from Honda, Hero, Bajaj, TVS, Suzuki, Yamaha, Royal Enfield and more."],
  ["When can I visit?", "Visit us on Gangapur Road, Nashik, Tuesday to Sunday from 9:30 AM to 7:30 PM. We’re closed on Mondays."],
  ["What if my bike needs extra work?", "We share a price estimate through your private link or by phone. Work starts only after you approve it."],
  ["How do I pay?", "Pay by UPI or cash at pickup and receive an itemized GST invoice."],
  ["How do loyalty points work?", "Earn one point for every ₹100 paid by cash or UPI. Each point takes ₹1 off a future service."],
];

const wrap = "mx-auto max-w-[1320px] px-5 sm:px-10 lg:px-16";
const action = "drive-button inline-flex items-center justify-center gap-3 rounded-lg bg-[#ff682c] font-bold text-black transition hover:bg-orange-400";
const label = "flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] before:h-0.5 before:w-8 before:bg-[#ff682c]";
const heading = "mt-4 text-4xl sm:text-5xl font-black tracking-[-.055em]";

export default function LandingPage() {
  return (
    <div className="bg-[#f6f5f1] text-neutral-950 selection:bg-orange-300">
      <header className="border-b border-white/10 bg-[#101112] text-white">
        <div className={wrap + " flex h-20 items-center justify-between gap-3"}>
          <Link href="/" className="flex items-center gap-2 font-black italic uppercase leading-none">
            <Dial />
            <span className="text-xl tracking-tight">Patil<span className="block text-[10px] tracking-[.14em]">Auto Care</span></span>
          </Link>
          <nav className="hidden gap-9 text-sm font-medium text-neutral-300 md:flex">
            <a className="hover:text-orange-400" href="#services">Services</a>
            <a className="hover:text-orange-400" href="#how-it-works">How it works</a>
            <a className="hover:text-orange-400" href="#faq">FAQs</a>
          </nav>
          <div className="flex items-center gap-4 sm:gap-7 text-sm font-semibold">
            <Link href="/login" className="hover:text-orange-400">Login</Link>
            <Link href="/book" className={action + " px-3 sm:px-5 py-3"}>Book service <ArrowUpRight size={17} className="hidden sm:block" /></Link>
          </div>
        </div>
      </header>
      <main>
        <section className="relative isolate overflow-hidden bg-[#101112] text-white">
          <div className="absolute right-0 bottom-0 -z-10 h-[50%] w-full md:h-full md:w-[76%]">
            <Image src="/service-hero.jpg" fill preload sizes="(min-width: 768px) 76vw, 100vw" className="object-cover object-center" alt="A mechanic servicing a motorcycle beside a scooter in the workshop" />
            <div className="absolute inset-0 bg-linear-to-b from-[#101112] via-transparent to-black/15 md:bg-linear-to-r md:from-[#101112] md:via-[#101112]/20 md:to-transparent" />
          </div>
          <div className={wrap + " pt-12 pb-[62vw] md:py-24 lg:py-28"}>
            <p className={label + " text-orange-400"}>Two-wheeler service</p>
            <h1 className="hero-title mt-6 text-[clamp(3rem,12vw,6rem)] md:text-[clamp(3.6rem,7vw,7rem)] font-black italic leading-[.97] tracking-[-.065em]">
              Ride ready.<br /><span className="text-[#ff682c]">Every time.</span>
            </h1>
            <p className="my-7 max-w-[25rem] text-base leading-relaxed text-neutral-300 lg:text-lg">
              Bike and scooter care in Nashik. Track your service from your phone and approve every extra cost before work begins.
            </p>
            <div className="flex flex-wrap items-center gap-5 sm:gap-8 text-sm">
              <Link className={action + " px-5 py-4 sm:px-7"} href="/book">Book a service <ArrowUpRight size={19} /></Link>
              <a className="flex items-center gap-2 font-semibold hover:text-orange-400" href="#services">Our services <ArrowDown size={16} /></a>
            </div>
          </div>
        </section>
        <div id="why-us" className="bg-[#1b1c1e] text-white">
          <div className={wrap + " grid gap-5 py-7 md:grid-cols-3 md:divide-x divide-white/15"}>
            {[
              { icon: MapPin, title: "Gangapur Road, Nashik", sub: "Patil Auto Care" },
              { icon: Clock3, title: "9:30 AM – 7:30 PM", sub: "Tuesday to Sunday" },
              { icon: ShieldCheck, title: "Upfront estimates", sub: "You approve extra work" },
            ].map(({ icon: Icon, title, sub }, i) => (
              <div key={title} className={"flex items-center gap-4 " + (i ? "md:pl-6 lg:pl-12" : "")}>
                <Icon className="shrink-0 text-[#ff682c]" size={26} />
                <div><strong className="text-sm lg:text-base">{title}</strong><p className="mt-1 text-sm text-neutral-400">{sub}</p></div>
              </div>
            ))}
          </div>
        </div>
        <section id="services" className={wrap + " py-20"}>
          <p className={label}>Workshop services</p>
          <h2 className={heading}>What we do</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.map(({ icon: Icon, name, detail }) => (
              <article key={name} className="service-tile rounded-2xl border border-black/10 bg-white p-6">
                <Icon size={32} className="text-orange-600" />
                <h3 className="mt-9 text-xl font-bold tracking-tight">{name}</h3>
                <p className="mt-2 text-sm leading-6 text-neutral-600">{detail}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="how-it-works" className="bg-[#151618] text-white">
          <div className={wrap + " py-16"}>
            <p className={label}>How it works</p>
            <div className="mt-10 grid gap-9 md:grid-cols-3">
              {[
                ["Book a slot", "Choose a time online or bring your two-wheeler straight to the workshop."],
                ["Track the work", "Check progress and review estimates on your private link, or choose phone updates."],
                ["Pick up your ride", "We’ll let you know when it’s ready. Pay at pickup and earn loyalty points."],
              ].map(([title, body], i) => (
                <div key={title} className="border-t border-white/20 pt-5">
                  <h3 className="text-xl font-bold"><span className="mr-4 italic text-[#ff682c]">0{i + 1}</span>{title}</h3>
                  <p className="mt-3 leading-7 text-neutral-300">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section id="faq" className={wrap + " grid gap-10 py-20 md:grid-cols-[2fr_3fr]"}>
          <div><p className={label}>FAQs</p><h2 className={heading}>Before you visit</h2></div>
          <div>{questions.map(([q, a]) => (
            <details key={q} className="group border-b border-black/15">
              <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 font-bold">{q}<Plus size={19} className="shrink-0 group-open:rotate-45" /></summary>
              <p className="pb-5 leading-7 text-neutral-600">{a}</p>
            </details>
          ))}</div>
        </section>
      </main>
      <footer className="bg-[#101112] text-white">
        <div className={wrap + " flex flex-wrap items-center gap-6 pt-10 pb-24 text-sm"}>
          <strong className="mr-auto text-xl font-black italic">Patil Auto Care</strong>
          <Link href="/login">Login</Link>
          <Link href="/book" className={action + " px-5 py-3"}>Book service <ArrowUpRight size={17} /></Link>
        </div>
      </footer>
      <ChatWidget />
    </div>
  );
}