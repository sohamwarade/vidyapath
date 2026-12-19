import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CompareBar } from '../college/CompareBar';

export const PublicLayout: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-[#F9FAFB]">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
    <CompareBar />
  </div>
);
