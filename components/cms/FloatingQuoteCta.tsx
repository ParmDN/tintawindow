'use client';

import {useEffect, useState, type ReactNode} from 'react';

export function FloatingQuoteCta({children}: {children: ReactNode}) {
  const [footerVisible, setFooterVisible] = useState(false);
  useEffect(() => {
    const footer = document.querySelector('.site-footer');
    if (!footer) return;
    if (typeof IntersectionObserver === 'function') {
      const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
      observer.observe(footer);
      return () => observer.disconnect();
    }
    const measure = () => setFooterVisible(footer.getBoundingClientRect().top < window.innerHeight);
    measure(); window.addEventListener('scroll', measure, {passive: true});
    return () => window.removeEventListener('scroll', measure);
  }, []);
  return <div className="desktop-enquiry-cta" hidden={footerVisible}>{children}</div>;
}
