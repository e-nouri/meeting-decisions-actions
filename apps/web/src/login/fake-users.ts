// Fake, until the API gives the users. The ids are those of the exercise data.
export type User = { id: string; name: string; title: string; organization: string };

export const fakeUsers: User[] = [
  { id: "u-101", name: "Camille Roussel", title: "Associée gérante", organization: "Cabinet Tilleul" },
  { id: "u-102", name: "Hugo Lemaire", title: "Consultant senior, chef de mission", organization: "Cabinet Tilleul" },
  { id: "u-103", name: "Inès Benali", title: "Consultante", organization: "Cabinet Tilleul" },
  { id: "u-201", name: "Hélène Moreau", title: "Directrice des opérations", organization: "Mutuelle des Trois Rivières" },
  { id: "u-202", name: "Julien Petit", title: "Chef de projet SI", organization: "Mutuelle des Trois Rivières" },
  {
    id: "u-203",
    name: "Julien Carpentier",
    title: "Responsable du service sinistres",
    organization: "Mutuelle des Trois Rivières",
  },
];
