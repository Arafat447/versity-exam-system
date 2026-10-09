import { useTranslation } from 'react-i18next';
import React from 'react';
import { lazy, Suspense } from 'react';
const Chart = lazy(() => import('react-apexcharts'));
import type { ApexOptions } from 'apexcharts';

interface PerformanceChartProps {
  data: { subject: string; marks_percentage: number }[];
}

const PerformanceChart: React.FC<PerformanceChartProps> = ({ data }) => {
  const { t } = useTranslation();
  const categories = data.length > 0 ? data.map((d) => d.subject) : ['No Data'];
  const seriesData = data.length > 0 ? data.map((d) => d.marks_percentage) : [0];

  const options: ApexOptions = {
    chart: {
      type: 'bar',
      toolbar: { show: false },
      fontFamily: 'Outfit, sans-serif',
    },
    plotOptions: {
      bar: {
        borderRadius: 8,
        columnWidth: '40%',
        distributed: true,
      },
    },
    dataLabels: {
      enabled: false,
    },
    colors: ['#465fff', '#12b76a', '#f79009', '#f04438', '#7a5af8'],
    xaxis: {
      categories,
      labels: {
        style: {
          colors: '#667085',
          fontSize: '12px',
        },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      max: 100,
      labels: {
        formatter: (val) => `${val}%`,
        style: {
          colors: '#667085',
        },
      },
    },
    grid: {
      borderColor: '#f2f4f7',
      strokeDashArray: 4,
    },
    tooltip: {
      y: {
        formatter: (val) => `${val}% Score`,
      },
    },
    legend: {
      show: false,
    },
  };

  const series = [
    {
      name: 'Score %',
      data: seriesData,
    },
  ];

  return (
    <div className="w-full">
      <Suspense fallback={<p role="status">{t('upgrade.loading')}</p>}><Chart options={options} series={series} type="bar" height={280} /></Suspense>
      <details className="mt-4 rounded-xl border border-gray-200 p-4 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-300"><summary className="cursor-pointer font-medium">{t('upgrade.chartData')}</summary><table className="mt-3 w-full text-start"><thead><tr><th scope="col" className="p-2 text-start">{t('upgrade.subject')}</th><th scope="col" className="p-2 text-end">{t('upgrade.score')}</th></tr></thead><tbody>{data.map((item,index) => <tr key={item.subject + index}><td className="p-2">{item.subject}</td><td className="p-2 text-end">{item.marks_percentage}%</td></tr>)}</tbody></table></details>
    </div>
  );
};

export default PerformanceChart;
