
import type { ReactNode } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  type ChartData,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { ArrowUp, ArrowDown } from "lucide-react";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler
);

interface CryptoCardProps {
  name: string;
  symbol: string;
  price: number;
  change: number;
  icon: ReactNode;
  iconColor: string;
  history: number[];
  currency?: string;
}

const options: ChartOptions<"line"> = {
  responsive: true,
  maintainAspectRatio: false,

  animation: {
    duration: 500,
  },

  scales: {
    x: {
      display: false,
    },
    y: {
      display: false,
      grace: "10%",
    },
  },

  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      enabled: false,
    },
  },

  elements: {
    point: {
      radius: 0,
      hoverRadius: 0,
    },
    line: {
      tension: 0.35,
      borderWidth: 1.5,
      borderCapStyle: "round",
      borderJoinStyle: "round",
    },
  },

  layout: {
    padding: 2,
  },
};

export default function CryptoGraphCard({
  name,
  symbol,
  price,
  change,
  icon,
  iconColor,
  history,
  currency = "USD",
}: CryptoCardProps) {
  const isPositive = change >= 0;
  const chartColor = isPositive
    ? "#30C9B3"
    : "#ED447A";

  const data: ChartData<"line"> = {
    labels: history.map((_, index) => index.toString()),

    datasets: [
      {
        data: history,
        borderColor: chartColor,
        fill: "start",

        // Gradient background
        backgroundColor: (context) => {
          const { ctx, chartArea } = context.chart;

          if (!chartArea) {
            return "transparent";
          }

          const gradient = ctx.createLinearGradient(
            0,
            chartArea.top,
            0,
            chartArea.bottom
          );

          gradient.addColorStop(0, `${chartColor}60`);
          gradient.addColorStop(0.5, `${chartColor}20`);
          gradient.addColorStop(1, `${chartColor}00`);

          return gradient;
        },
      },
    ],
  };

  const formattedPrice = price.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const ChangeIcon = isPositive ? ArrowUp : ArrowDown;

  return (
    <div className="w-full min-w-0 rounded-lg bg-[#1e1e24] p-5">

      {/* Icon and sparkline chart */}
      <div className="flex items-start justify-between gap-4">

        {/* Cryptocurrency icon */}
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-2xl font-semibold text-white"
          style={{ backgroundColor: iconColor }}
        >
          {icon}
        </div>

        {/* Chart and percentage */}
        <div className="flex w-[130px] flex-col items-end gap-1">

          <div className="relative h-[42px] w-full">
            <Line
              data={data}
              options={options}
              aria-label={`${name} price history`}
              role="img"
            />
          </div>

          <div
            className="flex items-center gap-1 text-sm font-semibold"
            style={{ color: chartColor }}
          >
            <ChangeIcon
              size={14}
              strokeWidth={3}
              className="drop-shadow-[0_0_4px_currentColor]"
            />

            <span>
              {Math.abs(change).toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      {/* Cryptocurrency name */}
      <p className="mt-1 text-sm font-medium text-[#9295a3]">
        {name}
      </p>

      {/* Price and symbol */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <h3 className="text-xl font-bold tracking-tight text-white">
          {currency} {formattedPrice}
        </h3>

        <span className="text-xs font-medium text-[#666b7b]">
          {symbol}
        </span>
      </div>
    </div>
  );
}
