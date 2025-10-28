import React from 'react';

interface SurveyTitleDecoratorProps {
  title: string;
}

export default function SurveyTitleDecorator({ title }: SurveyTitleDecoratorProps) {
  return (
    <div className="relative mb-6">
      {/* Poziomy pasek graficzny */}
      <div className="flex items-center space-x-3">
        {/* Gradient animation */}
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
        
        {/* Element graficzny */}
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 via-blue-600/15 to-purple-500/20 rounded-lg flex items-center justify-center shadow-xl ring-2 ring-white/10 backdrop-blur-sm overflow-hidden flex-shrink-0">
          <span className="relative z-10 text-white/80 text-base font-bold">Q</span>
        </div>
        
        {/* Gradient animation */}
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent"></div>
      </div>
      
      {/* Tytuł */}
      <h3 className="text-2xl font-bold text-white text-center mt-2">{title}</h3>
    </div>
  );
}

