import React from 'react';
import { Loader2 } from 'lucide-react';

const PageLoader = () => (
  <div className="h-full flex items-center justify-center py-24" role="status" aria-label="Loading">
    <Loader2 size={26} className="animate-spin text-emerald-500" />
  </div>
);

export default PageLoader;
