'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Menu } from 'lucide-react';

interface NavbarProps {
  onNavigate: (view: 'gallery' | 'archive' | 'about') => void;
  currentView: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigate, currentView }) => {
  return (
    <nav className="flex justify-between items-center w-full px-base h-20 bg-surface-container-low sticky top-0 z-50">
      <motion.div 
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="font-sans text-2xl font-[900] tracking-tighter cursor-pointer lowercase"
        onClick={() => onNavigate('gallery')}
      >
        skchbk
      </motion.div>
      
      <div className="hidden md:flex items-center space-x-12">
      </div>

      <div className="md:hidden">
        <Menu className="w-6 h-6" />
      </div>
    </nav>
  );
};
