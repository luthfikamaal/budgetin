"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  Copy,
  Check,
  Wallet,
  Receipt,
  Printer,
  CreditCard,
  TrendingUp,
  TrendingDown,
  Eye,
} from "lucide-react";
import { Pie, PieChart, Bar, BarChart, XAxis, YAxis, CartesianGrid, Cell, Label } from "recharts";
import { formatRupiah } from "@/lib/finance";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, type ChartConfig } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export interface Transaction {
  id: string;
  transactionId: string;
  date: string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  description: string;
  account: string;
  category: string;
}

export interface ReportSummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  currency: string;
}

export interface ReportData {
  reportId: string;
  userId: string;
  userName: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  summary: ReportSummary;
  categorySummary: Record<string, number>;
  transactions: Transaction[];
}

interface ReportClientViewProps {
  report: ReportData;
}

export default function ReportClientView({ report }: ReportClientViewProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [filterType, setFilterType] = React.useState<"ALL" | "INCOME" | "EXPENSE">("ALL");
  const [copied, setCopied] = React.useState(false);

  const formatDateLong = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    } catch {
      return dateStr;
    }
  };

  const formatDateShort = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return dateStr;
    }
  };

  const copyReportId = () => {
    navigator.clipboard.writeText(report.reportId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredTransactions = React.useMemo(() => {
    return report.transactions.filter((tx) => {
      const matchesSearch =
        tx.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.account.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === "ALL" || tx.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [report.transactions, searchTerm, filterType]);

  // --- Pie chart: category distribution ---
  const pieData = React.useMemo(() => {
    return Object.entries(report.categorySummary)
      .map(([name, value]) => ({ name, value, fill: `var(--color-${name.toLowerCase().replace(/\s+/g, "-")})` }))
      .sort((a, b) => b.value - a.value);
  }, [report.categorySummary]);

  const pieChartConfig = React.useMemo(() => {
    const colors = [
      "var(--chart-1)",
      "var(--chart-2)",
      "var(--chart-3)",
      "var(--chart-4)",
      "var(--chart-5)",
    ];
    const config: ChartConfig = {};
    pieData.forEach((item, i) => {
      const key = item.name.toLowerCase().replace(/\s+/g, "-");
      config[key] = {
        label: item.name,
        color: colors[i % colors.length],
      };
    });
    return config;
  }, [pieData]);

  const totalCategorySummary = React.useMemo(
    () => pieData.reduce((sum, d) => sum + d.value, 0),
    [pieData],
  );

  // --- Bar chart: income vs expense by category ---
  const barData = React.useMemo(() => {
    const map = new Map<string, { category: string; income: number; expense: number }>();
    for (const tx of report.transactions) {
      const existing = map.get(tx.category) ?? { category: tx.category, income: 0, expense: 0 };
      if (tx.type === "INCOME") existing.income += tx.amount;
      else existing.expense += tx.amount;
      map.set(tx.category, existing);
    }
    return Array.from(map.values()).sort((a, b) => (b.income + b.expense) - (a.income + a.expense));
  }, [report.transactions]);

  const barChartConfig = {
    income: { label: "Pemasukan", color: "var(--chart-2)" },
    expense: { label: "Pengeluaran", color: "var(--chart-5)" },
  } satisfies ChartConfig;

  // --- Summary stats ---
  const { totalIncome, totalExpense, netBalance } = report.summary;
  const savingsRate = totalIncome > 0 ? ((netBalance / totalIncome) * 100) : 0;
  const formatBalance = (amount: number) => {
    const formatted = formatRupiah(amount); // e.g. "Rp 45.987,50"
    const match = formatted.match(/^(Rp\s?-?)(.*?)(,[0-9]+)?$/);
    if (match) {
      return {
        prefix: match[1],
        integer: match[2],
        decimal: match[3] || ""
      };
    }
    return { prefix: "Rp ", integer: amount.toString(), decimal: "" };
  };

  const totalBar = totalIncome + totalExpense;
  const safeTotalBar = totalBar > 0 ? totalBar : 1;
  const incomePct = (totalIncome / safeTotalBar) * 100;
  const expensePct = (totalExpense / safeTotalBar) * 100;

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto px-4 py-6">
      {/* Top nav */}
      <div className="flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-3.5 w-3.5" />
          Cetak
        </Button>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Laporan {report.userName}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {formatDateLong(report.startDate)} – {formatDateLong(report.endDate)}
        </p>
        <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
          <button
            onClick={copyReportId}
            className="inline-flex items-center gap-1.5 font-mono border rounded px-2 py-1 hover:bg-muted transition-colors cursor-pointer"
          >
            {report.reportId.slice(0, 16)}…
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
          </button>
          <span>Dibuat {formatDateShort(report.createdAt)}</span>
        </div>
      </div>

      <Separator />

      {/* KPI row */}
      <Card className="border-none shadow-none bg-transparent mb-2">
        <CardContent className="flex flex-col items-center">
          <div className="flex items-center gap-2 text-foreground mb-4">
            <span className="font-medium text-base">Total Balance</span>
            <Eye className="h-4 w-4" />
          </div>

          <div className="flex items-baseline justify-center mb-8 gap-0.5">
            <span style={{ fontSize: "1.75rem", fontWeight: 500, opacity: 0.5 }} className="text-muted-foreground">
              {formatBalance(netBalance).prefix}
            </span>
            <span style={{ fontSize: "3.25rem", fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1 }} className="text-foreground">
              {formatBalance(netBalance).integer}
            </span>
            {formatBalance(netBalance).decimal && (
              <span style={{ fontSize: "1.75rem", fontWeight: 500, opacity: 0.5 }} className="text-muted-foreground">
                {formatBalance(netBalance).decimal}
              </span>
            )}
          </div>

          {/* Bars */}
          <div className="flex w-full max-w-sm h-10 gap-1.5 mb-8">
            <div className="h-full rounded-full" style={{ width: `${incomePct}%`, backgroundColor: '#69d2aa', minWidth: incomePct > 0 ? '16px' : '0' }} />
            <div className="h-full rounded-full" style={{ width: `${expensePct}%`, backgroundColor: '#f48fb1', minWidth: expensePct > 0 ? '16px' : '0' }} />
          </div>

          {/* Legends */}
          <div className="flex flex-col gap-4 w-full max-w-sm text-sm px-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#69d2aa' }} />
                <span className="font-medium text-foreground">Pemasukan</span>
              </div>
              <span className="font-medium text-muted-foreground">{incomePct.toFixed(0)}%</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#f48fb1' }} />
                <span className="font-medium text-foreground">Pengeluaran</span>
              </div>
              <span className="font-medium text-muted-foreground">{expensePct.toFixed(0)}%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie chart */}
        <Card className="flex flex-col">
          <CardHeader className="items-center pb-0">
            <CardTitle className="text-base">Distribusi Kategori</CardTitle>
            <CardDescription>Proporsi nominal per kategori</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 pb-0">
            {pieData.length === 0 ? (
              <div className="flex items-center justify-center h-52 text-sm text-muted-foreground">Tidak ada data.</div>
            ) : (
              <ChartContainer config={pieChartConfig} className="mx-auto aspect-square max-h-[280px]">
                <PieChart>
                  <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                  <Pie
                    data={pieData.map((d) => ({ ...d, name: d.name.toLowerCase().replace(/\s+/g, "-") }))}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    strokeWidth={4}
                    stroke="var(--background)"
                  >
                    <Label
                      content={({ viewBox }) => {
                        if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                          return (
                            <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                              <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-xl font-bold">
                                {formatRupiah(totalCategorySummary)}
                              </tspan>
                              <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} className="fill-muted-foreground text-xs">
                                Total
                              </tspan>
                            </text>
                          );
                        }
                      }}
                    />
                  </Pie>
                </PieChart>
              </ChartContainer>
            )}
          </CardContent>
          {pieData.length > 0 && (
            <CardFooter className="flex-col gap-2 text-sm">
              <div className="grid gap-1 w-full">
                {pieData.map((d, i) => {
                  const pct = totalCategorySummary > 0 ? ((d.value / totalCategorySummary) * 100).toFixed(0) : "0";
                  const colors = [
                    "var(--chart-1)",
                    "var(--chart-2)",
                    "var(--chart-3)",
                    "var(--chart-4)",
                    "var(--chart-5)",
                  ];
                  return (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: colors[i % colors.length] }} />
                        <span className="text-muted-foreground">{d.name}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-muted-foreground">{pct}%</span>
                        <span className="font-medium">{formatRupiah(d.value)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardFooter>
          )}
        </Card>

        {/* Bar chart */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="text-base">Pemasukan vs Pengeluaran</CardTitle>
            <CardDescription>Perbandingan per kategori</CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            {barData.length === 0 ? (
              <div className="flex items-center justify-center h-52 text-sm text-muted-foreground">Tidak ada data.</div>
            ) : (
              <ChartContainer config={barChartConfig} className="w-full min-h-[260px]">
                <BarChart data={barData} layout="vertical" barGap={2} margin={{ left: 0 }}>
                  <CartesianGrid horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => {
                      if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(0)}jt`;
                      if (v >= 1_000) return `${(v / 1_000).toFixed(0)}rb`;
                      return String(v);
                    }}
                    hide
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    tickLine={false}
                    axisLine={false}
                    width={70}
                    tickFormatter={(v) => v.length > 10 ? `${v.slice(0, 10)}…` : v}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="income" fill="var(--color-income)" radius={[0, 4, 4, 0]} barSize={16} />
                  <Bar dataKey="expense" fill="var(--color-expense)" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
          <CardFooter className="flex-col items-start gap-2 text-sm">
            <div className="flex gap-2 font-medium leading-none">
              {netBalance >= 0 ? (
                <>Surplus {formatRupiah(netBalance)} <TrendingUp className="h-4 w-4 text-emerald-500" /></>
              ) : (
                <>Defisit {formatRupiah(Math.abs(netBalance))} <TrendingDown className="h-4 w-4 text-rose-500" /></>
              )}
            </div>
            <div className="leading-none text-muted-foreground">
              Perbandingan arus masuk dan keluar per kategori
            </div>
          </CardFooter>
        </Card>
      </div>

      {/* Transactions */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Daftar Transaksi</CardTitle>
              <CardDescription>
                {filteredTransactions.length} dari {report.transactions.length} transaksi
              </CardDescription>
            </div>
            <div className="inline-flex rounded-lg border bg-muted/50 p-1 self-start sm:self-auto">
              {(["ALL", "INCOME", "EXPENSE"] as const).map((type) => {
                const label = type === "ALL" ? "Semua" : type === "INCOME" ? "Pemasukan" : "Pengeluaran";
                const isActive = filterType === type;
                return (
                  <button
                    key={type}
                    onClick={() => setFilterType(type)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${isActive ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="relative mt-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari deskripsi, kategori, atau akun..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-12 px-4">
              <Receipt className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Tidak ada transaksi ditemukan</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">Tanggal</TableHead>
                    <TableHead>Deskripsi</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Akun</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                        {formatDateShort(tx.date)}
                      </TableCell>
                      <TableCell className="font-medium max-w-[200px] truncate" title={tx.description}>
                        {tx.description}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{tx.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap">
                          <CreditCard className="h-3 w-3 shrink-0" />
                          {tx.account}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-semibold font-mono whitespace-nowrap">
                        <span className={tx.type === "INCOME" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                          {tx.type === "INCOME" ? "+" : "–"}{formatRupiah(tx.amount)}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
