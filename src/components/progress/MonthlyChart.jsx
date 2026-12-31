import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { useTheme } from "../../context/ThemeContext";
import { PLAN_MONTHS } from "../../data/readingPlan";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

export default function MonthlyChart({ byMonth }) {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const tickColor = dark ? "#9ba79f" : "#6c746c";

  const data = {
    labels: PLAN_MONTHS.map((month) => month.name.slice(0, 3)),
    datasets: [
      {
        label: "Days completed",
        data: PLAN_MONTHS.map((month) => byMonth[month.month]?.completed || 0),
        backgroundColor: dark ? "#7fc4a2" : "#2f6b4f",
        hoverBackgroundColor: dark ? "#d9b177" : "#b07a36",
        borderRadius: 6,
        maxBarThickness: 26,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => PLAN_MONTHS[items[0].dataIndex]?.name || "",
          label: (context) =>
            `${context.parsed.y} of ${PLAN_MONTHS[context.dataIndex].days.length} days completed`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: tickColor, font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        suggestedMax: 31,
        ticks: { stepSize: 5, color: tickColor, font: { size: 11 } },
        grid: { color: dark ? "rgba(255,255,255,0.07)" : "rgba(30,42,36,0.07)" },
        border: { display: false },
      },
    },
  };

  return (
    <div className="chart-wrap">
      <Bar key={resolvedTheme} data={data} options={options} />
    </div>
  );
}
