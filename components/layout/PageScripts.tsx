'use client';

import {useEffect} from 'react';
import {loadSiteScripts} from '../../lib/siteScripts';

/** This route marker commits with main, after its server-rendered content hydrates. */
export function PageScripts() {
  useEffect(() => {
    loadSiteScripts().catch(error => console.error('[site-controls]', error));
  }, []);
  return null;
}
