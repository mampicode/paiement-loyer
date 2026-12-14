import { useEffect, useMemo, useState } from "react";
import { getImpayesEnCours } from "../../services/paiementService";
import { useToast } from "../../context/ToastContext";

const formatCurrency = (value) =>
	`${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Number(value) || 0)} Ar`;

const formatDate = (value) => {
	if (!value) return "—";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "—";
	return new Intl.DateTimeFormat("fr-FR", {
		day: "2-digit",
		month: "short",
		year: "numeric",
	}).format(date);
};

const calculateRetard = (impaye) => {
	if (Number.isFinite(Number(impaye.nombreJoursRetard))) {
		return Math.max(0, Number(impaye.nombreJoursRetard));
	}
	if (!impaye.dateEcheance) return 0;
	const echeance = new Date(impaye.dateEcheance);
	const diff = Date.now() - echeance.getTime();
	return Number.isNaN(diff) ? 0 : Math.max(0, Math.floor(diff / 86400000));
};

const mapImpaye = (impaye) => {
	const contrat = impaye.contrat || {};
	const lot = contrat.lot || {};
	const foyer = lot.foyer || {};
	const locataire = contrat.locataire || {};
	const utilisateur = locataire.utilisateur || {};
	const nom = [utilisateur.prenom, utilisateur.nom].filter(Boolean).join(" ")
		|| locataire.nom
		|| locataire.prenom
		|| "Locataire inconnu";

	return {
		id: impaye.idImpaye,
		locataire: nom,
		foyer: foyer.nom || foyer.nomFoyer || "Foyer non renseigné",
		lot: lot.numero || lot.reference || lot.numeroLot || "—",
		montant: Number(impaye.montantRestant ?? impaye.montantDu ?? 0),
		echeance: formatDate(impaye.dateEcheance),
		dateEcheance: impaye.dateEcheance,
		retard: calculateRetard(impaye),
		statut: impaye.statut || "EN_COURS",
		relance: impaye.statut === "RELANCE",
	};
};

function Impayes() {
	const [rows, setRows] = useState([]);
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");
	const [retardFilter, setRetardFilter] = useState("Tous les retards");
	const [foyerFilter, setFoyerFilter] = useState("Tous les foyers");
	const { addToast } = useToast();

	useEffect(() => {
		const load = async () => {
			try {
				const data = await getImpayesEnCours();
				setRows((Array.isArray(data) ? data : []).map(mapImpaye));
			} catch (error) {
				console.warn("Impossible de charger les impayés depuis le backend.", error);
				setRows([]);
			} finally {
				setLoading(false);
			}
		};

		load();
	}, []);

	const filteredRows = useMemo(() => {
		return rows.filter((row) => {
			const matchesSearch = `${row.locataire} ${row.foyer} ${row.lot}`
				.toLowerCase()
				.includes(search.toLowerCase());

			const matchesRetard =
				retardFilter === "Tous les retards" ||
				(retardFilter === "0 à 7 jours" && row.retard <= 7) ||
				(retardFilter === "8 à 15 jours" && row.retard >= 8 && row.retard <= 15) ||
				(retardFilter === "> 15 jours" && row.retard > 15);

			const matchesFoyer = foyerFilter === "Tous les foyers" || row.foyer === foyerFilter;

			return matchesSearch && matchesRetard && matchesFoyer;
		});
	}, [rows, search, retardFilter, foyerFilter]);

	const totalDu = rows.reduce((sum, row) => sum + row.montant, 0);
	const locatairesConcerne = new Set(rows.map((row) => row.locataire)).size;
	const retardMax = rows.length > 0 ? Math.max(...rows.map((row) => row.retard)) : 0;
	const echeances = rows
		.map((row) => row.dateEcheance ? new Date(row.dateEcheance) : null)
		.filter((date) => date && !Number.isNaN(date.getTime()));
	const echeanceLaPlusAncienne = echeances.length > 0
		? new Date(Math.min(...echeances.map((date) => date.getTime())))
		: null;
	const foyerOptions = useMemo(
		() => [...new Set(rows.map((row) => row.foyer).filter(Boolean))].sort(),
		[rows]
	);

	const handleRelancer = (id) => {
		setRows((currentRows) =>
			currentRows.map((row) =>
				row.id === id
					? {
							...row,
							relance: true,
							statut: "RELANCE",
					  }
					: row
			)
		);
		addToast("Relance envoyée avec succès.", { type: "success" });
	};

	const exportCsv = () => {
		const headers = ["Locataire", "Foyer", "Lot", "Montant dû", "Échéance", "Retard"];
		const csvRows = filteredRows.map((row) => [
			row.locataire,
			row.foyer,
			row.lot,
			row.montant,
			row.echeance,
			`${row.retard} j de retard`,
		]);

		const csvContent = [headers, ...csvRows]
			.map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
			.join("\n");

		const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = "impayes.csv";
		link.click();
		URL.revokeObjectURL(url);
	};

	return (
		<div className="impayes-page">
			<div className="impayes-header">
				<div>
					<h1>Suivi des impayés</h1>
					<p>Identifiez les retards et priorisez vos relances.</p>
				</div>

				<button type="button" className="export-btn" onClick={exportCsv}>
					↗ Exporter la liste
				</button>
			</div>

			<div className="impayes-summary-grid">
				<div className="impaye-summary-card">
					<span>Total des sommes dues</span>
					<strong>{formatCurrency(totalDu)}</strong>
					<small>{loading ? "Chargement des données…" : `Au ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date())}`}</small>
				</div>

				<div className="impaye-summary-card">
					<span>Locataires concernés</span>
					<strong>{locatairesConcerne}</strong>
					<small>{locatairesConcerne} contrats avec solde restant</small>
				</div>

				<div className="impaye-summary-card">
					<span>Retard le plus ancien</span>
					<strong>{retardMax} jour{retardMax > 1 ? "s" : ""}</strong>
					<small>
						{echeanceLaPlusAncienne
							? `Échéance du ${formatDate(echeanceLaPlusAncienne)}`
							: "Aucune échéance enregistrée"}
					</small>
				</div>
			</div>

			<div className="impayes-toolbar">
				<div className="impayes-search-wrap">
					<span className="search-icon">⌕</span>
					<input
						type="text"
						value={search}
						placeholder="Rechercher un locataire..."
						onChange={(event) => setSearch(event.target.value)}
					/>
				</div>

				<div className="impayes-select-wrap">
					<select value={retardFilter} onChange={(event) => setRetardFilter(event.target.value)}>
						<option>Tous les retards</option>
						<option>0 à 7 jours</option>
						<option>8 à 15 jours</option>
						<option>&gt; 15 jours</option>
					</select>
				</div>

				<div className="impayes-select-wrap">
					<select value={foyerFilter} onChange={(event) => setFoyerFilter(event.target.value)}>
						<option>Tous les foyers</option>
						{foyerOptions.map((foyer) => (
							<option key={foyer} value={foyer}>
								{foyer}
							</option>
						))}
					</select>
				</div>
			</div>

			<div className="impayes-table-panel">
				<table className="impayes-table">
					<thead>
						<tr>
							<th>Locataire</th>
							<th>Foyer / Lot</th>
							<th>Montant dû</th>
							<th>Échéance</th>
							<th>Retard</th>
							<th className="actions-header"> </th>
						</tr>
					</thead>
					<tbody>
						{filteredRows.map((row) => (
							<tr key={row.id}>
								<td>{row.locataire}</td>
								<td>
									<span className="foyer-cell">{row.foyer}</span>
									<span className="lot-cell"> • {row.lot}</span>
								</td>
								<td>{formatCurrency(row.montant)}</td>
								<td>{row.echeance}</td>
								<td>
									<span className={`retard-pill ${row.retard > 15 ? "high" : "normal"}`}>
										{row.retard} jour{row.retard > 1 ? "s" : ""} de retard
									</span>
								</td>
								<td className="actions-cell">
									<button
										type="button"
										className={`relance-btn ${row.relance ? "sent" : ""}`}
										onClick={() => handleRelancer(row.id)}
										disabled={row.relance}
									>
										{row.relance ? "Relancé" : "Relancer"}
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="impayes-footer">
				<span>
					{filteredRows.length} dossiers • Total :{" "}
					{formatCurrency(filteredRows.reduce((sum, row) => sum + row.montant, 0))}
				</span>
			</div>
		</div>
	);
}

export default Impayes;