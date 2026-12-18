import React from 'react';
import {
  CorridorNode,
  NH44_NODES,
  PlannerStepData,
  RouteId,
  WeatherLayer,
} from '../data/whiteoutData';

interface PlannerMapProps {
  stepData: PlannerStepData;
  activeLayer: WeatherLayer;
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  zoomScale: number;
  showLabels: boolean;
  activeAltRoute: RouteId | null;
  originName: string;
  destinationName: string;
}

export const PlannerCartographicMap: React.FC<PlannerMapProps> = ({
  stepData,
  activeLayer,
  selectedNodeId,
  onSelectNode,
  zoomScale,
  showLabels,
  activeAltRoute,
  originName,
  destinationName,
}) => {
  // Determine segment colors dynamically from visibility and active weather layer
  const getSegmentStroke = (baseMinVis: number, isMissing?: boolean): string => {
    if (isMissing) return 'var(--wo-on-surface-muted)';
    const effectiveVis = stepData.minVis * (baseMinVis / 180);

    if (activeLayer === 'PM2.5' || activeLayer === 'PM10') {
      if (stepData.pm25 >= 180) return 'var(--wo-danger)';
      if (stepData.pm25 >= 135) return 'var(--wo-accent)';
      return 'var(--wo-on-surface)';
    }
    if (activeLayer === 'Humidity') {
      if (stepData.humidity >= 93) return 'var(--wo-danger)';
      if (stepData.humidity >= 80) return 'var(--wo-accent)';
      return 'var(--wo-on-surface)';
    }
    if (activeLayer === 'Fog risk') {
      if (stepData.fogRiskPct >= 75) return 'var(--wo-danger)';
      if (stepData.fogRiskPct >= 40) return 'var(--wo-accent)';
      return 'var(--wo-on-surface)';
    }

    if (effectiveVis < 200) return 'var(--wo-danger)';
    if (effectiveVis < 1000) return 'var(--wo-accent)';
    return 'var(--wo-on-surface)';
  };

  const getNodeMetricLabel = (node: CorridorNode): string => {
    const vis = Math.round(stepData.minVis * node.visMultiplier);
    if (activeLayer === 'PM2.5') return `${Math.max(40, stepData.pm25 + node.pm25Delta)} µg`;
    if (activeLayer === 'PM10') return `${Math.max(80, stepData.pm10 + Math.round(node.pm25Delta * 1.4))} µg`;
    if (activeLayer === 'Humidity') return `${Math.min(99, Math.max(45, stepData.humidity + node.humidityDelta))}%`;
    if (activeLayer === 'Fog risk') {
      const risk = Math.min(98, Math.max(4, Math.round(stepData.fogRiskPct / node.visMultiplier)));
      return `${risk}%`;
    }
    return `${vis.toLocaleString('en-US')} m`;
  };

  return (
    <svg
      viewBox="0 0 1060 720"
      preserveAspectRatio="xMidYMid slice"
      style={{ transform: `scale(${zoomScale.toFixed(2)})` }}
      className="w-full h-full block transition-transform duration-200 ease-out origin-center select-none"
      role="img"
      aria-label={`Monochromatic corridor map showing ${originName} to ${destinationName} segmented by ${activeLayer} forecast`}
    >
      <defs>
        <pattern id="wo-planner-grid" width="80" height="80" patternUnits="userSpaceOnUse">
          <path
            d="M 80 0 L 0 0 0 80"
            fill="none"
            stroke="var(--wo-map-grid)"
            strokeWidth="0.7"
          />
        </pattern>
      </defs>

      <rect width="1060" height="720" fill="var(--wo-surface)" />
      <rect width="1060" height="720" fill="url(#wo-planner-grid)" />

      {/* Shivalik Terrain Contours */}
      <g fill="none" stroke="var(--wo-map-contour)" strokeWidth="1">
        <path d="M 560 0 C 615 48, 690 95, 780 135 C 865 172, 960 198, 1060 232" />
        <path d="M 610 0 C 665 42, 740 84, 825 120 C 905 152, 985 178, 1060 205" />
        <path d="M 665 0 C 718 36, 790 72, 872 104 C 940 130, 1005 150, 1060 174" />
        <path d="M 725 0 C 776 30, 845 60, 922 86 C 975 104, 1020 120, 1060 138" />
      </g>

      {/* District / State Boundaries */}
      <g fill="none" stroke="var(--wo-outline-subtle)" strokeWidth="1" strokeDasharray="6 4">
        <path d="M 220 160 L 420 210 L 585 245 L 675 315 L 650 450 L 560 595" />
        <path d="M 380 440 L 520 420 L 650 450" />
        <path d="M 465 95 L 545 145 L 585 245" />
      </g>

      {/* Rivers */}
      <g fill="none" stroke="var(--wo-map-river)" strokeWidth="1.6">
        <path d="M 710 38 C 685 160, 668 275, 658 375 C 648 475, 628 575, 642 720" />
        <path d="M 605 28 C 525 48, 430 64, 315 72 C 210 78, 105 68, 0 60" />
        <path d="M 580 124 C 510 180, 430 250, 310 302 C 195 352, 95 372, 0 388" />
        <path d="M 575 170 C 548 220, 528 265, 488 296" />
      </g>

      {showLabels && (
        <g
          fontFamily="Spline Sans Mono, monospace"
          fontSize="9"
          fill="var(--wo-on-surface-muted)"
          letterSpacing="1.4"
        >
          <text x="670" y="345" transform="rotate(-85 670 345)">
            YAMUNA RIVER
          </text>
          <text x="200" y="60">SUTLEJ RIVER</text>
          <text x="210" y="330" transform="rotate(-22 210 330)">
            GHAGGAR RIVER
          </text>
        </g>
      )}

      {/* Charcoal Secondary Roads & Highway Network */}
      <g fill="none" stroke="var(--wo-map-road)" strokeWidth="1.3">
        <ellipse cx="605" cy="595" rx="82" ry="50" />
        <path d="M 605 595 C 490 562, 370 520, 250 474 C 145 432, 65 402, 0 380" />
        <path d="M 605 595 L 445 720" />
        <path
          d="M 605 595 L 522 544 C 485 456, 465 355, 440 232 L 465 190 L 492 92"
          stroke={activeAltRoute === 'nh152d' ? 'var(--wo-accent)' : 'var(--wo-map-road)'}
          strokeWidth={activeAltRoute === 'nh152d' ? '3.5' : '1.4'}
          strokeDasharray={activeAltRoute === 'nh152d' ? undefined : 'none'}
        />
        <path d="M 605 595 C 680 546, 735 508, 795 468" />
        <path d="M 465 152 L 340 128 L 205 98" />
        <path d="M 492 92 L 620 26" />
        <path
          d="M 605 595 C 645 520, 678 440, 688 355 C 696 280, 670 210, 610 155 L 492 92"
          stroke={activeAltRoute === 'yamunanagar' ? 'var(--wo-accent)' : 'var(--wo-map-road)'}
          strokeWidth={activeAltRoute === 'yamunanagar' ? '3.5' : '1.3'}
        />
        <path d="M 465 152 C 555 130, 655 120, 760 132" />
      </g>

      {/* Highway Shields */}
      {showLabels && (
        <g fontFamily="Spline Sans Mono, monospace" fontSize="8.5" fill="var(--wo-on-surface)">
          <rect
            x="260"
            y="458"
            width="34"
            height="15"
            fill="var(--wo-surface-pure)"
            stroke="var(--wo-outline)"
            strokeWidth="0.9"
          />
          <text x="265" y="468">NH-9</text>
          <rect
            x="448"
            y="340"
            width="48"
            height="15"
            fill="var(--wo-surface-pure)"
            stroke={activeAltRoute === 'nh152d' ? 'var(--wo-accent)' : 'var(--wo-outline)'}
            strokeWidth="0.9"
          />
          <text x="453" y="350">NH-152D</text>
          <rect
            x="595"
            y="118"
            width="44"
            height="15"
            fill="var(--wo-surface-pure)"
            stroke={activeAltRoute === 'yamunanagar' ? 'var(--wo-accent)' : 'var(--wo-outline)'}
            strokeWidth="0.9"
          />
          <text x="600" y="128">NH-344</text>
        </g>
      )}

      {/* Atmospheric Fog Plume Layer */}
      <g
        className="transition-opacity duration-300 ease-out"
        style={{ opacity: stepData.fogOpacity }}
      >
        <ellipse cx="550" cy="375" rx="145" ry="90" fill="var(--wo-map-fog-1)" opacity="0.62" />
        <ellipse cx="520" cy="275" rx="120" ry="72" fill="var(--wo-map-fog-2)" opacity="0.52" />
        <ellipse cx="585" cy="480" rx="105" ry="60" fill="var(--wo-map-fog-1)" opacity="0.55" />
      </g>

      {/* NH-44 Segmented Route */}
      <path
        d="M 605 595 L 580 492"
        fill="none"
        stroke={getSegmentStroke(420)}
        strokeWidth="4.5"
        strokeLinecap="square"
      />
      <path
        d="M 580 492 L 548 424"
        fill="none"
        stroke={getSegmentStroke(240)}
        strokeWidth="4.5"
        strokeLinecap="square"
      />
      <path
        d="M 548 424 L 542 350"
        fill="none"
        stroke={getSegmentStroke(155)}
        strokeWidth="5"
        strokeLinecap="square"
      />
      <path
        d="M 542 350 L 512 284"
        fill="none"
        stroke={getSegmentStroke(220, true)}
        strokeWidth="4"
        strokeDasharray="7 5"
        strokeLinecap="butt"
      />
      <path
        d="M 512 284 L 465 190"
        fill="none"
        stroke={getSegmentStroke(260)}
        strokeWidth="4.5"
        strokeLinecap="square"
      />
      <path
        d="M 465 190 L 480 128 L 492 92"
        fill="none"
        stroke={getSegmentStroke(520)}
        strokeWidth="4.5"
        strokeLinecap="square"
      />

      {/* Secondary City Labels */}
      {showLabels && (
        <g
          fill="var(--wo-on-surface-muted)"
          fontFamily="Spline Sans Mono, monospace"
          fontSize="9.5"
          letterSpacing="0.8"
        >
          <rect x="248" y="472" width="4" height="4" />
          <text x="208" y="464">HISAR</text>
          <rect x="368" y="518" width="4" height="4" />
          <text x="332" y="536">ROHTAK</text>
          <rect x="752" y="492" width="4" height="4" />
          <text x="762" y="496">MEERUT</text>
          <rect x="338" y="126" width="4" height="4" />
          <text x="285" y="118">PATIALA</text>
          <rect x="203" y="96" width="4" height="4" />
          <text x="148" y="88">LUDHIANA</text>
          <rect x="815" y="182" width="4" height="4" />
          <text x="826" y="186">DEHRADUN</text>
          <rect x="640" y="20" width="4" height="4" />
          <text x="650" y="24">SHIMLA</text>
        </g>
      )}

      {/* Interactive NH-44 Corridor City Nodes */}
      {NH44_NODES.map((node) => {
        const isSelected = node.id === selectedNodeId;
        const isEndpoint = node.id === 'delhi' || node.id === 'chandigarh';
        const displayTitle =
          node.id === 'delhi'
            ? originName.toUpperCase()
            : node.id === 'chandigarh'
              ? destinationName.toUpperCase()
              : node.name.toUpperCase();

        const labelX =
          node.id === 'kurukshetra' || node.id === 'ambala' ? node.x - 102 : node.x + 14;

        return (
          <g
            key={node.id}
            onClick={() => onSelectNode(node.id)}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`Inspect ${node.name} sector telemetry`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNode(node.id);
              }
            }}
          >
            {/* Generous hit target */}
            <circle cx={node.x} cy={node.y} r="18" fill="transparent" />

            {isSelected && (
              <rect
                x={node.x - 9}
                y={node.y - 9}
                width="18"
                height="18"
                fill="none"
                stroke="var(--wo-on-surface)"
                strokeWidth="1.2"
              />
            )}
            <rect
              x={node.x - (isEndpoint || isSelected ? 5 : 3.5)}
              y={node.y - (isEndpoint || isSelected ? 5 : 3.5)}
              width={isEndpoint || isSelected ? 10 : 7}
              height={isEndpoint || isSelected ? 10 : 7}
              fill={
                isSelected
                  ? 'var(--wo-accent)'
                  : node.id === 'panipat' && stepData.minVis < 200
                    ? 'var(--wo-danger)'
                    : 'var(--wo-on-surface)'
              }
              stroke={isSelected ? 'var(--wo-on-surface)' : 'none'}
              strokeWidth={isSelected ? 1.5 : 0}
            />
            {showLabels && (
              <text
                x={labelX}
                y={node.y + 4}
                fontFamily="Spline Sans Mono, monospace"
                fontSize={isEndpoint ? '11' : '9.5'}
                fontWeight={isEndpoint || isSelected ? '600' : '400'}
                fill="var(--wo-on-surface)"
                letterSpacing={isEndpoint ? '1' : '0.4'}
              >
                {displayTitle}
                {isSelected ? ` · ${getNodeMetricLabel(node)}` : ''}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
