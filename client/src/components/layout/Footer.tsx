import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Globe, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';

export const Footer: React.FC = () => (
  <footer className="bg-[#0D2B5A] text-slate-200 border-t border-[#1D4ED8]/40">
    <div className="container-page py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
      <div>
        <BrandLogo dark />
        <p className="mt-4 text-sm text-[#BFDBFE] leading-relaxed">
          An independent Indian education discovery and admission platform built around transparent data provenance,
          student empowerment, and structured comparisons.
        </p>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-[#FDE047]">
          <ShieldCheck className="w-3.5 h-3.5" /> Verified & Sample Data Clearly Labelled
        </div>
      </div>

      <div>
        <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Explore Portal</h4>
        <ul className="space-y-2.5 text-sm text-[#BFDBFE]">
          <li><Link to="/colleges" className="hover:text-[#FDE047] transition">Colleges Directory</Link></li>
          <li><Link to="/courses" className="hover:text-[#FDE047] transition">Courses & Degrees</Link></li>
          <li><Link to="/exams" className="hover:text-[#FDE047] transition">Entrance Examinations</Link></li>
          <li><Link to="/admissions" className="hover:text-[#FDE047] transition">Admission Notices</Link></li>
          <li><Link to="/predictor" className="hover:text-[#FDE047] transition">College Predictor</Link></li>
          <li><Link to="/compare" className="hover:text-[#FDE047] transition">Compare Colleges</Link></li>
        </ul>
      </div>

      <div>
        <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Company & Legal</h4>
        <ul className="space-y-2.5 text-sm text-[#BFDBFE]">
          <li><Link to="/about" className="hover:text-[#FDE047] transition">About Us</Link></li>
          <li><Link to="/contact" className="hover:text-[#FDE047] transition">Contact Support</Link></li>
          <li><Link to="/articles" className="hover:text-[#FDE047] transition">News & Articles</Link></li>
          <li><Link to="/privacy" className="hover:text-[#FDE047] transition">Privacy Policy</Link></li>
          <li><Link to="/terms" className="hover:text-[#FDE047] transition">Terms & Conditions</Link></li>
          <li><Link to="/admin/login" className="hover:text-[#FDE047] transition">Admin Console</Link></li>
        </ul>
      </div>

      <div>
        <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Contact</h4>
        <ul className="space-y-3 text-sm text-[#BFDBFE]">
          <li className="flex items-start gap-2.5">
            <Mail className="w-4 h-4 text-[#FFC107] shrink-0 mt-0.5" />
            <span>support@vidyapath.in</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Phone className="w-4 h-4 text-[#FFC107] shrink-0 mt-0.5" />
            <span>+91 20 4000 1234</span>
          </li>
          <li className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#FFC107] shrink-0 mt-0.5" />
            <span>Baner Road, Pune, Maharashtra 411045, India</span>
          </li>
          <li className="flex items-center gap-3 pt-2">
            {['LinkedIn', 'YouTube', 'X', 'Instagram'].map((network) => (
              <a
                key={network}
                href={`#${network.toLowerCase()}`}
                onClick={(e) => e.preventDefault()}
                title={network}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-[#FFC107] hover:text-[#0D2B5A] transition text-xs font-bold"
              >
                {network === 'YouTube' ? <Globe className="w-3.5 h-3.5" /> : network.charAt(0)}
              </a>
            ))}
          </li>
        </ul>
      </div>
    </div>

    <div className="border-t border-white/10 bg-[#091f42]">
      <div className="container-page py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#93C5FD]">
        <p>© {new Date().getFullYear()} VidyaPath Education Technologies. All rights reserved.</p>
        <p>Sample data entries are marked explicitly. Always confirm details on official institute portals.</p>
      </div>
    </div>
  </footer>
);
