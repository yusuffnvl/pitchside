import React from "react";
import { LeagueView } from "@/components/standings/LeagueView";

export default function LeaguePage({ params }: { params: { code: string } }) {
  return <LeagueView leagueCode={params.code} />;
}
