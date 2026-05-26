'use client';

import React from 'react';
import { motion } from 'motion/react';
import siteMeta from '@/sitemeta.json';

export const Hero: React.FC = () => {
  return (
    <header className="px-base py-16 md:px-base lg:px-base mb-12 border-b border-outline/10 rounded-b-xl">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-7xl mx-auto"
      >
        <p className="font-mono text-[1.5rem] leading-relaxed max-w-4xl mb-6 opacity-80">
          I am <a href={siteMeta.links.authorGithub} className="hover:text-primary transition-colors underline underline-offset-4 decoration-1">{siteMeta.github.username}</a>, keeper of this sketchbook (a collection of p5.js programs which are 'unsurprisingly' called sketches). Though all to be seen is already here, <a href={siteMeta.links.authorGithub} className="hover:text-primary transition-colors underline underline-offset-4 decoration-1">one can go to the list of sketches</a> for reference.

          <br />
          <br />
          One can also play around with a sketch's code by changing the values of the control variables and see the results instantly.

          A lot of comments in the code are included to explain important parts.
          <br />
          <br />

          This is a "breathing space" for creativity and nothing more, (please) treat it as such. Enjoy 🖼️!
        </p>
      </motion.div>
    </header>
  );
};
