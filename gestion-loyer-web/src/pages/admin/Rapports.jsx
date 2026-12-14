import { useEffect, useMemo, useState } from "react";
import {
	getChiffreAffaires,
	getRapportImpayes,
	getRapportPaiements,
} from "../../services/rapportService";
import { useToast } from "../../context/ToastContext";

const emptyReportStats = [
	{ label: "Chiffre d’affaires", value: "0", kicker: "Ar • Chargement", type: "primary" },
	{ label: "Montant attendu", value: "0", kicker: "Ar • Chargement", type: "secondary" },
	{ label: "Taux de recouvrement", value: "0 %", kicker: "Calcul en cours", type: "secondary" },
	{ label: "Reste à encaisser", value: "0", kicker: "Ar • Chargement", type: "secondary" },
];

const paymentModeLabels = ["Mobile Money", "Espèces"];

const emptyPaymentModes = paymentModeLabels.map((label) => ({ label, value: 0 }));

const mergePaymentModes = (modes) => {
	const merged = new Map(paymentModeLabels.map((label) => [label, 0]));
	modes.forEach((mode) => merged.set(mode.label, Number(mode.value) || 0));
	return [...merged].map(([label, value]) => ({ label, value }));
};

const monthLabels = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const currentYear = new Date().getFullYear();
// Les 12 derniers mois, le plus recent d'abord.
const periodChoices = Array.from({ length: 12 }, (_, index) => {
	const date = new Date(currentYear, new Date().getMonth() - index, 1);
	return `${monthLabels[date.getMonth()]} ${date.getFullYear()}`;
});

const formatAriary = (value) => `${new Intl.NumberFormat("fr-FR").format(Math.round(Number(value) || 0))} Ar`;

function Rapports() {
	const [selectedMonth, setSelectedMonth] = useState(String(currentYear));
	const [selectedFoyerPeriod, setSelectedFoyerPeriod] = useState(periodChoices[0]);
	const [reportStats, setReportStats] = useState(emptyReportStats);
	const [monthlyData, setMonthlyData] = useState([]);
	const [paymentModes, setPaymentModes] = useState(emptyPaymentModes);
	const [foyerRows, setFoyerRows] = useState([]);
	const [exportMessage, setExportMessage] = useState("");
	const { addToast } = useToast();

	useEffect(() => {
		const load = async () => {
			try {
				const year = Number(selectedMonth);
				const periodYear = Number(selectedFoyerPeriod.split(" ")[1]);
				const monthNames = [
					"Janvier",
					"Février",
					"Mars",
					"Avril",
					"Mai",
					"Juin",
					"Juillet",
					"Août",
					"Septembre",
					"Octobre",
					"Novembre",
					"Décembre",
				];
				const monthName = selectedFoyerPeriod.split(" ")[0];
				const monthNumber = monthNames.findIndex((name) => name === monthName) + 1;

				const [ca, impayes, paiements] = await Promise.all([
					getChiffreAffaires(monthNumber > 0 ? monthNumber : null, periodYear).catch(() => null),
					getRapportImpayes(monthNumber > 0 ? monthNumber : null, periodYear).catch(() => null),
					getRapportPaiements(monthNumber > 0 ? monthNumber : null, periodYear).catch(() => null),
				]);

				const totalCa = Number(ca?.totalEncaissements ?? ca?.total ?? 0);
				// Attendu = loyers des contrats en cours ; les fiches d'impayés ne sont pas créées automatiquement.
				const lignes = Array.isArray(paiements?.foyers) ? paiements.foyers : [];
				const montantAttendu = lignes.reduce((sum, row) => sum + Number(row.attendu || 0), 0);
				const totalReste = lignes.reduce((sum, row) => sum + Number(row.reste || 0), 0);
				const taux = montantAttendu > 0 ? (totalCa * 100) / montantAttendu : 0;

				setReportStats([
					{
						label: "Chiffre d’affaires",
						value: formatAriary(totalCa),
						kicker: `Ar • ${monthName || "Période"} ${periodYear}`,
						type: "primary",
					},
					{
						label: "Montant attendu",
						value: formatAriary(montantAttendu),
						kicker: `Ar • Loyers de ${monthName ? monthName.toLowerCase() : "période"}`,
						type: "secondary",
					},
					{
						label: "Taux de recouvrement",
						value: `${taux.toFixed(1)} %`,
						kicker: "Calculé sur les paiements validés",
						type: "secondary",
					},
					{
						label: "Reste à encaisser",
						value: formatAriary(totalReste),
						kicker: "Ar • Attendu non encaissé sur la période",
						type: "secondary",
					},
				]);

				const annual = year === periodYear ? paiements : await getRapportPaiements(null, year).catch(() => null);
				if (Array.isArray(annual?.series) && annual.series.length > 0) {
					setMonthlyData(
						annual.series.map((entry) => {
							const amount = Number(entry.value ?? entry.montant ?? 0);
							return {
								month: entry.month || entry.label || "M",
								value: amount,
								accent: amount >= 500000 ? "strong" : "soft",
							};
						})
					);
				}

				if (Array.isArray(paiements?.modes)) {
					setPaymentModes(mergePaymentModes(paiements.modes));
				} else {
					setPaymentModes(emptyPaymentModes);
				}

				if (Array.isArray(paiements?.foyers)) {
					setFoyerRows(
						paiements.foyers.map((row) => ({
							foyer: row.foyer,
							lots: row.lots,
							attendu: formatAriary(row.attendu ?? 0),
							encaisse: formatAriary(row.encaisse ?? 0),
							reste: formatAriary(row.reste ?? 0),
							taux: `${Number(row.taux ?? 0).toFixed(1)} %`,
						}))
					);
				}
			} catch (error) {
				console.warn("Rapports backend indisponible.", error);
				setReportStats([
					{ label: "Chiffre d’affaires", value: "0 Ar", kicker: "Données indisponibles", type: "primary" },
					{ label: "Montant attendu", value: "0 Ar", kicker: "Données indisponibles", type: "secondary" },
					{ label: "Taux de recouvrement", value: "0 %", kicker: "Données indisponibles", type: "secondary" },
					{ label: "Reste à encaisser", value: "0 Ar", kicker: "Données indisponibles", type: "secondary" },
				]);
				setMonthlyData([]);
				setPaymentModes(emptyPaymentModes);
				setFoyerRows([]);
			}
		};

		load();
	}, [selectedMonth, selectedFoyerPeriod]);

	const totalRecouvrement = useMemo(() =>
			monthlyData.reduce((sum, item) => sum + item.value, 0),
		[monthlyData]);

	const monthlyMax = useMemo(() =>
			Math.max(1, ...monthlyData.map((item) => item.value)),
		[monthlyData]);

	const handleExport = () => {
		const lines = [
			["Foyer", "Lots occupés", "Attendu", "Encaisse", "Reste dû", "Taux"],
			...foyerRows.map((row) => [
				row.foyer,
				row.lots,
				row.attendu,
				row.encaisse,
				row.reste,
				row.taux,
			]),
		];
		const csv = lines
			.map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(";"))
			.join("\n");
		const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = `rapport-performance-${selectedMonth}.csv`;
		document.body.appendChild(link);
		link.click();
		link.remove();
		URL.revokeObjectURL(url);
		setExportMessage("Rapport exporté avec succès.");
		addToast("Rapport exporté avec succès.");
		window.setTimeout(() => setExportMessage(""), 2200);
	};

	return (
		<div className="reports-page">
			<div className="reports-header-row">
				<div>
					<h1>Rapports & performance</h1>
					<p>Suivez vos revenus et le taux de recouvrement de votre parc.</p>
				</div>

				<button
					type="button"
					className="reports-export-btn"
					onClick={handleExport}
				>
					↗ Exporter le rapport
				</button>
			</div>

			{exportMessage && (
				<p style={{ margin: "0 0 16px", color: "var(--success)", fontSize: 14 }}>
					{exportMessage}
				</p>
			)}

			<div className="reports-metrics-grid">
				{reportStats.map((item) => (
					<div
						key={item.label}
						className={`report-metric-card ${item.type}`}
					>
						<span>{item.label}</span>
						<strong>{item.value}</strong>
						<small>{item.kicker}</small>
					</div>
				))}
			</div>

			<div className="reports-panels-grid">
				<div className="report-panel chart-panel">
					<div className="panel-header-inline">
						<div>
							<h2>Encaissements mensuels</h2>
							<small>Montants en Ariary</small>
						</div>
						<select
							value={selectedMonth}
							onChange={(event) =>
								setSelectedMonth(event.target.value)
							}
							className="mini-select"
						>
							{[0, 1, 2].map((ecart) => <option key={ecart} value={currentYear - ecart}>{currentYear - ecart}</option>)}
						</select>
					</div>

					<div className="chart-figure">{formatAriary(totalRecouvrement)}</div>

					<div
						className="bar-chart"
						aria-label="Graphique des encaissements mensuels"
					>
						{monthlyData.map((item) => (
							<div key={item.month} className="bar-stack-item">
								<div className="bar-shell">
									<div
										className={`bar-fill ${item.accent}`}
										style={{ height: `${item.value > 0 ? Math.max(6, (item.value / monthlyMax) * 100) : 0}%` }}
										title={`${item.month}: ${formatAriary(item.value)}`}
									/>
								</div>
								<span>{item.month}</span>
							</div>
						))}
					</div>
				</div>

				<div className="report-panel payment-mode-panel">
					<h2>Modes de paiement</h2>
					<div className="mode-list">
						{paymentModes.map((mode) => (
							<div key={mode.label} className="mode-row">
								<div className="mode-label-row">
									<span>{mode.label}</span>
									<strong>{mode.value}%</strong>
								</div>
								<div className="progress-track">
									<div
										className="progress-bar"
										style={{ width: `${mode.value}%` }}
									/>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>

			<div className="report-panel performance-panel">
				<div className="panel-header-inline performance-header">
					<h2>Performance par foyer</h2>
					<select
						value={selectedFoyerPeriod}
						onChange={(event) =>
							setSelectedFoyerPeriod(event.target.value)
						}
						className="mini-select"
					>
						{periodChoices.map((periode) => <option key={periode} value={periode}>{periode}</option>)}
					</select>
				</div>

				<table className="report-table">
					<thead>
						<tr>
							<th>Foyer</th>
							<th>Lots occupés</th>
							<th>Attendu</th>
							<th>Encaisse</th>
							<th>Reste dû</th>
							<th>Taux</th>
						</tr>
					</thead>
					<tbody>
						{foyerRows.map((row) => (
							<tr key={row.foyer}>
								<td>{row.foyer}</td>
								<td>{row.lots}</td>
								<td>{row.attendu}</td>
								<td>{row.encaisse}</td>
								<td>{row.reste}</td>
								<td>{row.taux}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}

export default Rapports;