import type { League, LeagueId, Team } from "@/lib/types";

export const leagues: Record<LeagueId, League> = {
  pl: { id: "pl", name: "Premier League", country: "England" },
  ll: { id: "ll", name: "La Liga", country: "Spain" },
  sa: { id: "sa", name: "Serie A", country: "Italy" },
  bl: { id: "bl", name: "Bundesliga", country: "Germany" },
  np: { id: "np", name: "NPFL", country: "Nigeria" },
};

const t = (id: string, name: string, code: string, bg: string, fg: string): Team => ({ id, name, code, bg, fg });

export const teams: Record<string, Team> = Object.fromEntries(
  [
    t("ars", "Arsenal", "ARS", "#DB0007", "#ffffff"),
    t("liv", "Liverpool", "LIV", "#C8102E", "#F6EB61"),
    t("mci", "Man City", "MCI", "#6CABDD", "#1C2C5B"),
    t("che", "Chelsea", "CHE", "#034694", "#ffffff"),
    t("tot", "Tottenham", "TOT", "#ffffff", "#132257"),
    t("new", "Newcastle", "NEW", "#241F20", "#ffffff"),
    t("avl", "Aston Villa", "AVL", "#670E36", "#95BFE5"),
    t("mun", "Man United", "MUN", "#DA291C", "#FBE122"),
    t("rma", "Real Madrid", "RMA", "#ffffff", "#00529F"),
    t("sev", "Sevilla", "SEV", "#ffffff", "#D71920"),
    t("bar", "Barcelona", "BAR", "#A50044", "#ffffff"),
    t("vil", "Villarreal", "VIL", "#FFE667", "#005187"),
    t("atm", "Atlético Madrid", "ATM", "#CB3524", "#ffffff"),
    t("rso", "Real Sociedad", "RSO", "#0067B1", "#ffffff"),
    t("bet", "Real Betis", "BET", "#0BB363", "#ffffff"),
    t("val", "Valencia", "VAL", "#ffffff", "#EE3524"),
    t("int", "Inter", "INT", "#0068A8", "#ffffff"),
    t("nap", "Napoli", "NAP", "#12A0D7", "#ffffff"),
    t("juv", "Juventus", "JUV", "#ffffff", "#111111"),
    t("mil", "AC Milan", "MIL", "#FB090B", "#111111"),
    t("rom", "Roma", "ROM", "#8E1F2F", "#F0BC42"),
    t("laz", "Lazio", "LAZ", "#87D8F7", "#15366F"),
    t("ata", "Atalanta", "ATA", "#1E71B8", "#111111"),
    t("fio", "Fiorentina", "FIO", "#482E92", "#ffffff"),
    t("bay", "Bayern Munich", "FCB", "#DC052D", "#ffffff"),
    t("b04", "Leverkusen", "B04", "#1a1a1a", "#E32221"),
    t("bvb", "Dortmund", "BVB", "#FDE100", "#111111"),
    t("rbl", "RB Leipzig", "RBL", "#ffffff", "#DD0741"),
    t("eny", "Enyimba", "ENY", "#0B6E3B", "#ffffff"),
    t("ran", "Rangers Intl", "RAN", "#ED1C24", "#ffffff"),
    t("riv", "Rivers United", "RIV", "#1E4DA1", "#ffffff"),
    t("kan", "Kano Pillars", "KAN", "#FFD200", "#0a3d2e"),
  ].map((x) => [x.id, x]),
);
