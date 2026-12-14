import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getFoyers, searchFoyers, deleteFoyer } from "../../services/foyerService";
import { getLots } from "../../services/lotService";
import ConfirmationDialog from "../../components/ConfirmationDialog";
import ActionIcon from "../../components/ActionIcon";

function Foyers() {
	const navigate = useNavigate();
	const [foyers, setFoyers] = useState([]);
	const [allFoyers, setAllFoyers] = useState([]);
	const [search, setSearch] = useState("");
	const [typeFilter, setTypeFilter] = useState("Tous les types");
	const [viewMode, setViewMode] = useState("list");
	const [page, setPage] = useState(1);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [deleteId, setDeleteId] = useState(null);
	const [openMenuId, setOpenMenuId] = useState(null);

	useEffect(() => {
		const load = async () => {
			try {
				const [data, lots] = await Promise.all([getFoyers(), getLots().catch(() => [])]);
				if (Array.isArray(data) && data.length > 0) {
					const lotList = Array.isArray(lots) ? lots : [];
					const enriched = data.map((foyer) => {
						const foyerId = String(foyer.idFoyer ?? foyer.id);
						const foyerLots = lotList.filter((lot) =>
							String(lot.idFoyer ?? lot.foyerId ?? lot.foyer?.idFoyer ?? lot.foyer?.id) === foyerId
						);
						const occupes = foyerLots.filter((lot) => {
							const status = String(lot.statut || "").toUpperCase().replace(/É/g, "E");
							return status === "OCCUPÉ" || status === "OCCUPE";
						}).length;
						return {
							...foyer,
							lots: foyerLots.length,
							occupes,
							loyerMensuel: foyerLots.reduce((sum, lot) => sum + Number(lot.loyerBase ?? lot.loyer ?? 0), 0),
						};
					});
					setFoyers(enriched);
					setAllFoyers(enriched);
				}
			} catch (error) {
				setFoyers([]);
				setAllFoyers([]);
			}
		};
		load();
	}, []);

	const filteredFoyers = useMemo(() => {
		const query = search.trim().toLowerCase();
		return foyers.filter((foyer) => {
			const matchesQuery =
				!query ||
				foyer.nom?.toLowerCase().includes(query) ||
				foyer.adresse?.toLowerCase().includes(query) ||
				foyer.ville?.toLowerCase().includes(query) ||
				foyer.quartier?.toLowerCase().includes(query);

			const matchesType =
				typeFilter === "Tous les types" ||
				foyer.typeFoyer === typeFilter ||
				(typeFilter === "Immeuble" && (foyer.typeFoyer === "Immeuble" || !foyer.typeFoyer)) ||
				(typeFilter === "Maison" && foyer.typeFoyer === "Maison");

			return matchesQuery && matchesType;
		});
	}, [foyers, search, typeFilter]);

	const pageSize = 4;
	const totalPages = Math.max(1, Math.ceil(filteredFoyers.length / pageSize));
	const currentPage = Math.min(page, totalPages);

	useEffect(() => {
		setPage(1);
	}, [search, typeFilter]);

	const pageItems = filteredFoyers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

	const handleSearch = (value) => {
		setSearch(value);
		setFoyers(allFoyers);
		setPage(1);
	};

	const handleDelete = async (id) => {
		setDialogOpen(true);
		setDeleteId(id);
	};

	const confirmDelete = async () => {
		setDialogOpen(false);
		if (deleteId != null) {
			try {
				await deleteFoyer(deleteId);
				setFoyers((prev) => prev.filter((foyer) => foyer.idFoyer !== deleteId));
				setAllFoyers((prev) => prev.filter((foyer) => foyer.idFoyer !== deleteId));
			} catch (error) {
				console.error("Failed to delete foyer:", error);
			}
		}
	};

	return (
		<div className="foyers-page-shell">
			<div className="foyers-page-panel">
				<div className="foyers-header-row">
					<div className="foyers-header-copy">
						<h1>Foyers &amp; lots</h1>
						<p>
							{foyers.length} foyer(s) ·{" "}
							{foyers.reduce((sum, foyer) => sum + Number(foyer.lots || 0), 0)} lot(s) · Une vue claire sur votre
							patrimoine.
						</p>
					</div>
					<button
						type="button"
						className="foyer-primary-btn"
						onClick={() => navigate("/admin/foyers/nouveau")}
					>
						<ActionIcon name="home" />
						<span>Nouveau foyer</span>
					</button>
				</div>

				<div className="foyers-toolbar">
					<div className="foyers-search-box">
						<span className="search-icon" aria-hidden="true">
							⌕
						</span>
						<input
							type="text"
							value={search}
							onChange={(e) => handleSearch(e.target.value)}
							placeholder="Rechercher un foyer, une adresse..."
						/>
					</div>

					<div className="foyers-filter-box">
						<select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
							<option>Tous les types</option>
							<option>Immeuble</option>
							<option>Maison</option>
						</select>
					</div>
				</div>

				<div className={viewMode === "card" ? "foyers-card-grid" : "foyers-card-grid list-view"}>
					{pageItems.map((foyer) => (
						<article key={foyer.idFoyer ?? foyer.nom} className="foyer-card">
							<div className="foyer-card-topbar">
								<span className="foyer-card-type">{foyer.typeFoyer || "Immeuble"}</span>
								<div style={{ position: "relative" }}>
									<button
										type="button"
										className="foyer-more-btn"
										aria-label="Plus d'options"
										onClick={() => setOpenMenuId(openMenuId === foyer.idFoyer ? null : foyer.idFoyer)}
									>
										•••
									</button>
									{openMenuId === foyer.idFoyer && (
										<div
											style={{
												position: "absolute",
												right: 0,
												top: 30,
												zIndex: 20,
												width: 170,
												background: "#fff",
												border: "1px solid #e2e8f0",
												borderRadius: 8,
												boxShadow: "0 12px 30px rgba(15,23,42,.12)",
												padding: 6,
											}}
										>
											<button
												type="button"
												onClick={() => navigate(`/admin/foyers/${foyer.idFoyer}`)}
												style={{
													width: "100%",
													border: 0,
													background: "transparent",
													textAlign: "left",
													padding: "9px 10px",
													cursor: "pointer",
													color: "#334155",
												}}
											>
												Voir les détails
											</button>
											<button
												type="button"
												onClick={() => navigate(`/admin/foyers/${foyer.idFoyer}/modifier`)}
												style={{
													width: "100%",
													border: 0,
													background: "transparent",
													textAlign: "left",
													padding: "9px 10px",
													cursor: "pointer",
													color: "#334155",
												}}
											>
												Modifier
											</button>
											<button
												type="button"
												onClick={() => {
													setOpenMenuId(null);
													handleDelete(foyer.idFoyer);
												}}
												style={{
													width: "100%",
													border: 0,
													background: "transparent",
													textAlign: "left",
													padding: "9px 10px",
													cursor: "pointer",
													color: "#dc2626",
												}}
											>
												Supprimer
											</button>
										</div>
									)}
								</div>
							</div>

							<div className="foyer-card-body">
								<h2>{foyer.nom}</h2>
								<p className="foyer-city">
									{[foyer.ville, foyer.quartier].filter(Boolean).join(" · ") || "Localisation non renseignée"}
								</p>
							</div>

							<div className="foyer-stats-row">
								<div className="foyer-stat">
									<span className="foyer-stat-label">LOTS</span>
									<strong>{foyer.lots ?? foyer.nbrLots ?? 0}</strong>
								</div>
								<div className="foyer-stat">
									<span className="foyer-stat-label">OCCUPÉS</span>
									<strong>{foyer.occupes ?? foyer.nbOccuper ?? 0}</strong>
								</div>
								<div className="foyer-stat revenue">
									<span className="foyer-stat-label">LOYERS MENSUELS</span>
									<strong>
										{Number(foyer.loyerMensuel ?? foyer.loyer ?? 0).toLocaleString("fr-FR")} Ar
									</strong>
								</div>
							</div>

							<button
								type="button"
								className="foyer-detail-link"
								onClick={() => navigate(`/admin/foyers/${foyer.idFoyer ?? 1}`)}
							>
								Voir le foyer <span aria-hidden="true">→</span>
							</button>
						</article>
					))}
				</div>

				<div className="foyers-footer-row">
					<div className="foyers-count">{filteredFoyers.length} foyer(s)</div>
					<div className="pagination-box">
						<button
							type="button"
							className="pagination-arrow"
							disabled={currentPage === 1}
							onClick={() => setPage((p) => Math.max(1, p - 1))}
						>
							←
						</button>
						{Array.from({ length: totalPages }, (_, index) => index + 1).map((pageIndex) => (
							<button
								key={pageIndex}
								type="button"
								className={currentPage === pageIndex ? "page-number active" : "page-number"}
								onClick={() => setPage(pageIndex)}
							>
								{pageIndex}
							</button>
						))}
						<button
							type="button"
							className="pagination-arrow"
							disabled={currentPage === totalPages}
							onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
						>
							→
						</button>
					</div>
				</div>
			</div>

			<ConfirmationDialog
				open={dialogOpen}
				onClose={() => setDialogOpen(false)}
				onConfirm={confirmDelete}
				title="Confirmer la suppression"
				message="Êtes-vous sûr de vouloir supprimer ce foyer ? Cette action est irréversible."
			/>
		</div>
	);
}

export default Foyers;