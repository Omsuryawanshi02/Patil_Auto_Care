"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bike,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  LogIn,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  Wrench,
  Zap,
} from "lucide-react";
import { ChatWidget } from "@/components/ChatWidget";

const FAQS = [
  {
    q: "What are your workshop hours?",
    a: "We are open Tuesday to Sunday from 9:30 AM to 7:30 PM at Gangapur Road, Nashik. We are closed on Mondays.",
  },
  {
    q: "How do extra-work approvals work?",
    a: "If our technicians find any additional work needed during servicing, we send you a clear cost estimate on your private status link (or call you if you prefer Calls Only). No extra work starts without your approval.",
  },
  {
    q: "What payment modes do you accept?",
    a: "We accept UPI and Cash, and provide itemized GST invoices for your service.",
  },
  {
    q: "How do Loyalty Points work?",
    a: "You earn 1 Loyalty Point for every ₹100 spent via UPI or Cash. Each point equals ₹1 discount on your future servicing.",
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white text-neutral-900 flex flex-col selection:bg-red-600 selection:text-white">
      {/* Top Info Bar (Mathew's Cars style) */}
      <div className="bg-neutral-950 text-neutral-300 text-xs border-b border-neutral-800">
        <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-red-500" />
              Gangapur Road, Nashik
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-red-500" />
              Tue – Sun: 9:30 AM – 7:30 PM (Closed Mon)
            </span>
          </div>
          <Link href="/login" className="text-neutral-200 hover:text-red-400 font-semibold transition">
            Customer &amp; Staff Login →
          </Link>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="bg-white/95 backdrop-blur-md border-b border-neutral-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-600/20">
              <Wrench className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="font-extrabold text-lg text-neutral-950 leading-tight tracking-tight">
                Patil Auto Care
              </div>
              <div className="text-[11px] font-medium text-neutral-500 leading-none">
                Multi-Brand Two-Wheeler Service
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-neutral-700">
            <a href="#services" className="hover:text-red-600 transition">
              Services
            </a>
            <a href="#why-us" className="hover:text-red-600 transition">
              Why Choose Us
            </a>
            <a href="#how-it-works" className="hover:text-red-600 transition">
              How It Works
            </a>
            <a href="#faq" className="hover:text-red-600 transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-neutral-800 border border-neutral-300 hover:bg-neutral-100 transition"
            >
              <LogIn className="w-4 h-4" />
              Login
            </Link>
            <Link
              href="/book"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-600/25 transition"
            >
              <CalendarCheck className="w-4 h-4" />
              Book Appointment
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-neutral-950 text-white overflow-hidden">
        <div className="pointer-events-none absolute -top-20 right-0 w-[520px] h-[520px] bg-red-600/20 blur-[130px] rounded-full" />
        <div className="pointer-events-none absolute bottom-0 left-0 w-[360px] h-[360px] bg-red-700/10 blur-[120px] rounded-full" />

        <div className="relative max-w-6xl mx-auto px-4 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-600/15 border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              Serving Nashik Riders • Gangapur Road
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08]">
              Complete Two-Wheeler Care{" "}
              <span className="text-red-500">Under One Roof.</span>
            </h1>

            <p className="text-neutral-300 text-base sm:text-lg leading-relaxed max-w-xl">
              Expert scooter and motorcycle servicing with genuine spare parts, live status updates on
              your phone, zero-surprise approvals, and loyalty rewards on every visit.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-600/30 transition text-sm"
              >
                Book Appointment
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#services"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold rounded-xl border border-neutral-700 transition text-sm"
              >
                View All Services →
              </a>
            </div>
          </div>

          {/* Right Service Image Link */}
          <div className="lg:col-span-5">
            <Link
              href="/book"
              className="group relative block rounded-2xl overflow-hidden border border-neutral-800 shadow-2xl hover:border-red-500/60 transition"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/service-hero.jpg"
                alt="Patil Auto Care Two-Wheeler Service Workshop"
                className="w-full h-72 sm:h-80 object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-red-400">
                    Patil Auto Care • Nashik
                  </div>
                  <div className="text-sm font-bold text-white">
                    Book Your Two-Wheeler Service
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full bg-red-600 group-hover:bg-red-500 text-white flex items-center justify-center shadow-lg transition shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Our Services Section */}
      <section id="services" className="bg-neutral-50 py-16 border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-red-600">
              Our Expertise
            </span>
            <h2 className="text-3xl font-extrabold text-neutral-950 tracking-tight">Our Services</h2>
            <p className="text-sm text-neutral-600">
              Complete maintenance and repair for all scooters and motorcycles.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                title: "General Service",
                desc: "Multi-point inspection, air filter cleaning, chain lubrication, and safety tuning.",
                Icon: Wrench,
              },
              {
                title: "Engine Oil Change",
                desc: "Genuine 10W30 engine oil replacement with drain plug and gasket inspection.",
                Icon: Zap,
              },
              {
                title: "Brake & Clutch Repair",
                desc: "Brake pad replacement, disc caliper cleaning, and smooth clutch adjustment.",
                Icon: ShieldCheck,
              },
              {
                title: "Engine & Electrical",
                desc: "Spark plug service, starting trouble diagnosis, battery, and wiring checks.",
                Icon: Bike,
              },
              {
                title: "Live Bike Status Link",
                desc: "Track your two-wheeler status and approve extra work right from your phone.",
                Icon: Smartphone,
              },
              {
                title: "Pickup Alerts & GST Billing",
                desc: "Instant WhatsApp or phone call pickup notification with itemized GST invoice.",
                Icon: PhoneCall,
              },
            ].map((s) => {
              const Icon = s.Icon;
              return (
                <div
                  key={s.title}
                  className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm hover:shadow-lg hover:border-red-300 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-neutral-950">{s.title}</h3>
                  <p className="text-xs text-neutral-600 mt-2 leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Us (Dark Contrast Section) */}
      <section id="why-us" className="bg-neutral-950 text-white py-16">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-red-500">
              Why Choose Us
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight">
              Patil Auto Care — Built on Trust &amp; Transparency
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: "Zero Surprise Bills",
                desc: "Every extra work item is sent to you with a clear price before we start.",
              },
              {
                title: "All Major Brands",
                desc: "Honda, Hero, Bajaj, TVS, Suzuki, Yamaha, Royal Enfield & more.",
              },
              {
                title: "WhatsApp or Calls Only",
                desc: "We notify you the way you prefer — one-tap WhatsApp or a direct phone call.",
              },
              {
                title: "Loyalty Points",
                desc: "Earn points on every UPI or Cash payment and redeem them on your next visit.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-2.5"
              >
                <CheckCircle2 className="w-5 h-5 text-red-500" />
                <h3 className="font-bold text-base">{item.title}</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white py-16 border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-red-600">
              Simple Process
            </span>
            <h2 className="text-3xl font-extrabold text-neutral-950">How It Works</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Book Appointment",
                desc: "Choose your service slot online or walk in at our Gangapur Road workshop.",
              },
              {
                step: "02",
                title: "Track & Approve",
                desc: "Follow progress via your private link and approve any extra work before it starts.",
              },
              {
                step: "03",
                title: "Pickup & Earn",
                desc: "Get notified as soon as your bike is ready, pay via UPI/Cash, and earn loyalty points.",
              },
            ].map((step) => (
              <div key={step.step} className="bg-neutral-50 rounded-2xl border border-neutral-200 p-6">
                <span className="inline-block text-xs font-extrabold text-white bg-red-600 px-3 py-1 rounded-full">
                  STEP {step.step}
                </span>
                <h3 className="font-bold text-lg text-neutral-950 mt-4">{step.title}</h3>
                <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Get Started CTA */}
      <section className="bg-gradient-to-r from-red-700 via-red-600 to-red-700 text-white py-14 px-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="text-xs font-bold uppercase tracking-widest text-red-100">
              Get Started Today
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Ready for Hassle-Free Two-Wheeler Servicing?
            </h2>
            <p className="text-sm text-red-100">
              Book your appointment online or sign up for a customer account to track your rewards.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/book"
              className="px-6 py-3.5 bg-white text-red-700 hover:bg-neutral-100 font-extrabold rounded-xl text-sm shadow-lg transition"
            >
              Book Appointment
            </Link>
            <Link
              href="/login"
              className="px-6 py-3.5 bg-neutral-950 hover:bg-neutral-900 text-white font-bold rounded-xl text-sm shadow-lg transition"
            >
              Customer Sign Up / Login
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="bg-neutral-50 py-16">
        <div className="max-w-3xl mx-auto px-4 space-y-6">
          <div className="text-center space-y-1.5">
            <span className="text-xs font-extrabold uppercase tracking-widest text-red-600">
              Questions
            </span>
            <h2 className="text-3xl font-extrabold text-neutral-950">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-bold text-sm text-neutral-950"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-neutral-500 transition-transform ${
                        isOpen ? "rotate-180 text-red-600" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-neutral-600 leading-relaxed border-t border-neutral-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-neutral-950 text-neutral-400 border-t border-neutral-800 py-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <div className="font-bold text-white text-sm">Patil Auto Care</div>
            <div>Gangapur Road, Nashik • Open Tue – Sun: 9:30 AM – 7:30 PM (Closed Monday)</div>
          </div>
          <div className="flex gap-5 font-medium">
            <Link href="/book" className="hover:text-red-400 transition">
              Book Appointment
            </Link>
            <Link href="/login" className="hover:text-red-400 transition">
              Login
            </Link>
          </div>
        </div>
      </footer>

      <ChatWidget />
    </div>
  );
}
