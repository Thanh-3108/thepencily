import React from 'react';
import { X } from 'lucide-react';

interface MathReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

export const MathReferenceModal: React.FC<MathReferenceModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reference-sheet-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="bg-white border border-[#DDE2EC] rounded-xl shadow-xl w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#1A1D24] text-white">
          <h2 id="reference-sheet-title" className="text-base font-semibold">
            Reference Sheet
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Reference Sheet"
            className="p-1.5 rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-[#1A1D24]">
          {/* Row 1: 2D Area & Pythagorean & Special Triangles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Circle */}
            <div className="p-3 border border-[#E5E9F2] rounded-lg flex flex-col items-center text-center">
              <svg viewBox="0 0 90 70" className="w-20 h-16 mb-2" aria-hidden="true">
                <circle cx="45" cy="35" r="26" fill="none" stroke="#1A1D24" strokeWidth="1.5" />
                <line x1="45" y1="35" x2="71" y2="35" stroke="#2346D9" strokeWidth="1.5" />
                <circle cx="45" cy="35" r="2" fill="#1A1D24" />
                <text x="56" y="30" fontSize="11" fontStyle="italic" fill="#1A1D24">r</text>
              </svg>
              <div className="font-mono text-xs leading-relaxed">
                <div>A = πr²</div>
                <div>C = 2πr</div>
              </div>
            </div>

            {/* Rectangle */}
            <div className="p-3 border border-[#E5E9F2] rounded-lg flex flex-col items-center text-center">
              <svg viewBox="0 0 90 70" className="w-20 h-16 mb-2" aria-hidden="true">
                <rect x="16" y="18" width="56" height="34" fill="none" stroke="#1A1D24" strokeWidth="1.5" />
                <text x="41" y="64" fontSize="11" fontStyle="italic" fill="#1A1D24">l</text>
                <text x="76" y="39" fontSize="11" fontStyle="italic" fill="#1A1D24">w</text>
              </svg>
              <div className="font-mono text-xs leading-relaxed">
                <div>A = lw</div>
              </div>
            </div>

            {/* Triangle */}
            <div className="p-3 border border-[#E5E9F2] rounded-lg flex flex-col items-center text-center">
              <svg viewBox="0 0 90 70" className="w-20 h-16 mb-2" aria-hidden="true">
                <polygon points="15,54 75,54 40,14" fill="none" stroke="#1A1D24" strokeWidth="1.5" />
                <line x1="40" y1="14" x2="40" y2="54" stroke="#2346D9" strokeWidth="1.2" strokeDasharray="3,2" />
                <text x="44" y="39" fontSize="10" fontStyle="italic" fill="#1A1D24">h</text>
                <text x="42" y="66" fontSize="11" fontStyle="italic" fill="#1A1D24">b</text>
              </svg>
              <div className="font-mono text-xs leading-relaxed">
                <div>A = ½bh</div>
              </div>
            </div>

            {/* Right Triangle */}
            <div className="p-3 border border-[#E5E9F2] rounded-lg flex flex-col items-center text-center">
              <svg viewBox="0 0 90 70" className="w-20 h-16 mb-2" aria-hidden="true">
                <polygon points="18,54 72,54 18,16" fill="none" stroke="#1A1D24" strokeWidth="1.5" />
                <rect x="18" y="46" width="8" height="8" fill="none" stroke="#1A1D24" strokeWidth="1.2" />
                <text x="8" y="38" fontSize="11" fontStyle="italic" fill="#1A1D24">a</text>
                <text x="43" y="66" fontSize="11" fontStyle="italic" fill="#1A1D24">b</text>
                <text x="49" y="32" fontSize="11" fontStyle="italic" fill="#1A1D24">c</text>
              </svg>
              <div className="font-mono text-xs leading-relaxed">
                <div>c² = a² + b²</div>
              </div>
            </div>
          </div>

          {/* Row 2: Special Right Triangles */}
          <div>
            <h3 className="text-xs font-semibold text-[#525B6B] mb-2">Special Right Triangles</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 border border-[#E5E9F2] rounded-lg flex items-center justify-around">
                <svg viewBox="0 0 130 85" className="w-32 h-20" aria-hidden="true">
                  <polygon points="18,70 108,70 18,14" fill="none" stroke="#1A1D24" strokeWidth="1.5" />
                  <rect x="18" y="60" width="10" height="10" fill="none" stroke="#1A1D24" strokeWidth="1.2" />
                  <text x="6" y="46" fontSize="11" fontStyle="italic" fill="#1A1D24">x</text>
                  <text x="52" y="82" fontSize="11" fontStyle="italic" fill="#1A1D24">x√3</text>
                  <text x="68" y="38" fontSize="11" fontStyle="italic" fill="#1A1D24">2x</text>
                  <text x="23" y="32" fontSize="10" fill="#2346D9">60°</text>
                  <text x="76" y="66" fontSize="10" fill="#2346D9">30°</text>
                </svg>
                <div className="font-mono text-xs text-[#525B6B] space-y-1">
                  <div className="font-semibold text-[#1A1D24]">30°–60°–90°</div>
                  <div>Legs: x, x√3</div>
                  <div>Hypotenuse: 2x</div>
                </div>
              </div>

              <div className="p-4 border border-[#E5E9F2] rounded-lg flex items-center justify-around">
                <svg viewBox="0 0 120 85" className="w-28 h-20" aria-hidden="true">
                  <polygon points="22,70 86,70 22,12" fill="none" stroke="#1A1D24" strokeWidth="1.5" />
                  <rect x="22" y="60" width="10" height="10" fill="none" stroke="#1A1D24" strokeWidth="1.2" />
                  <text x="10" y="45" fontSize="11" fontStyle="italic" fill="#1A1D24">s</text>
                  <text x="50" y="82" fontSize="11" fontStyle="italic" fill="#1A1D24">s</text>
                  <text x="60" y="37" fontSize="11" fontStyle="italic" fill="#1A1D24">s√2</text>
                  <text x="27" y="32" fontSize="10" fill="#2346D9">45°</text>
                  <text x="60" y="66" fontSize="10" fill="#2346D9">45°</text>
                </svg>
                <div className="font-mono text-xs text-[#525B6B] space-y-1">
                  <div className="font-semibold text-[#1A1D24]">45°–45°–90°</div>
                  <div>Legs: s, s</div>
                  <div>Hypotenuse: s√2</div>
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: 3D Solids */}
          <div>
            <h3 className="text-xs font-semibold text-[#525B6B] mb-2">Volume Formulas</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              <div className="p-3 border border-[#E5E9F2] rounded-lg">
                <div className="text-xs font-medium text-[#525B6B] mb-1">Rectangular Prism</div>
                <div className="font-mono text-xs font-semibold">V = lwh</div>
              </div>
              <div className="p-3 border border-[#E5E9F2] rounded-lg">
                <div className="text-xs font-medium text-[#525B6B] mb-1">Cylinder</div>
                <div className="font-mono text-xs font-semibold">V = πr²h</div>
              </div>
              <div className="p-3 border border-[#E5E9F2] rounded-lg">
                <div className="text-xs font-medium text-[#525B6B] mb-1">Sphere</div>
                <div className="font-mono text-xs font-semibold">V = (4/3)πr³</div>
              </div>
              <div className="p-3 border border-[#E5E9F2] rounded-lg">
                <div className="text-xs font-medium text-[#525B6B] mb-1">Cone</div>
                <div className="font-mono text-xs font-semibold">V = (1/3)πr²h</div>
              </div>
              <div className="p-3 border border-[#E5E9F2] rounded-lg">
                <div className="text-xs font-medium text-[#525B6B] mb-1">Pyramid</div>
                <div className="font-mono text-xs font-semibold">V = (1/3)lwh</div>
              </div>
            </div>
          </div>

          {/* Row 4: Official Facts */}
          <ul className="text-sm text-[#1A1D24] space-y-1.5 border-t border-[#E5E9F2] pt-4 list-disc pl-5">
            <li>The number of degrees of arc in a circle is 360.</li>
            <li>The number of radians of arc in a circle is 2π.</li>
            <li>The sum of the measures in degrees of the angles of a triangle is 180.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
