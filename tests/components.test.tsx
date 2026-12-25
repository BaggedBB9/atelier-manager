import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import StatCard from "../src/components/StatCard";
import HistoryView from "../src/components/HistoryView";
import InventoryView from "../src/components/InventoryView";
import ItemModal from "../src/components/ItemModal";
import type { Item, Movement } from "../src/lib/types";

const noop = () => {};

const sampleItem: Item = {
  id: "i1",
  name: "Perceuse visseuse",
  category: "outil",
  subcategory: "Électroportatif",
  reference: "PWS-18V",
  location: "Armoire A",
  quantity: 3,
  minQuantity: 1,
  unit: "appareil",
  price: 159,
  status: "disponible",
  notes: "",
  createdAt: "2024-01-01T00:00:00.000Z",
};

const lowItem: Item = {
  ...sampleItem,
  id: "i2",
  name: "Disques à tronçonner",
  category: "consommable",
  subcategory: "Abrasifs",
  quantity: 2,
  minQuantity: 10,
  unit: "disque",
};

function renderInventory(items: Item[], alertsOnlyRequested = false) {
  return render(
    <InventoryView
      items={items}
      alertsOnlyRequested={alertsOnlyRequested}
      onAlertFilterConsumed={noop}
      onCreate={noop}
      onEdit={noop}
      onDelete={noop}
      onMovement={noop}
      onExportCsv={noop}
      onExportJson={noop}
      onImportJson={noop}
      onReset={noop}
    />,
  );
}

describe("StatCard", () => {
  it("affiche le libellé, la valeur et l'indication", () => {
    render(<StatCard label="Outils" value="12" hint="références" />);
    expect(screen.getByText("Outils")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("références")).toBeInTheDocument();
  });
});

describe("HistoryView", () => {
  it("affiche un message quand il n'y a aucun mouvement", () => {
    render(<HistoryView items={[sampleItem]} movements={[]} />);
    expect(screen.getByText(/Aucun mouvement enregistré/i)).toBeInTheDocument();
  });

  it("affiche les mouvements avec leur signe et leur article", () => {
    const movements: Movement[] = [
      {
        id: "m1",
        itemId: "i1",
        type: "sortie",
        quantity: 1,
        date: "2024-05-01T10:00:00.000Z",
        person: "Karim",
        notes: "Chantier",
      },
      {
        id: "m2",
        itemId: "i1",
        type: "retour",
        quantity: 1,
        date: "2024-05-02T10:00:00.000Z",
        person: "Karim",
        notes: "",
      },
    ];
    render(<HistoryView items={[sampleItem]} movements={movements} />);
    // Le nom apparaît dans les lignes du tableau et dans le menu de filtre :
    // on vérifie donc le tableau lui-même.
    const table = screen.getByRole("table");
    expect(within(table).getAllByText("Perceuse visseuse")).toHaveLength(2);
    expect(within(table).getByText("−1")).toBeInTheDocument();
    expect(within(table).getByText("+1")).toBeInTheDocument();
    expect(within(table).getByText("Chantier")).toBeInTheDocument();
  });
});

describe("InventoryView", () => {
  it("affiche l'état vide et le bouton de création", () => {
    renderInventory([]);
    expect(screen.getByText("Votre inventaire est vide")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "+ Nouvel article" }),
    ).toHaveLength(2);
  });

  it("affiche les articles et signale les alertes de stock", () => {
    renderInventory([sampleItem, lowItem]);
    expect(screen.getByText("Perceuse visseuse")).toBeInTheDocument();
    expect(screen.getByText("Disques à tronçonner")).toBeInTheDocument();
    expect(screen.getByText("seuil 10")).toBeInTheDocument();
    expect(screen.getByText(/2 articles affichés sur 2/)).toBeInTheDocument();
  });

  it("filtre par recherche et par catégorie", () => {
    renderInventory([sampleItem, lowItem]);

    fireEvent.change(screen.getByLabelText("Rechercher un article"), {
      target: { value: "disques" },
    });
    expect(screen.queryByText("Perceuse visseuse")).not.toBeInTheDocument();
    expect(screen.getByText("Disques à tronçonner")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Catégorie/), { target: { value: "outil" } });
    expect(screen.getByText("Aucun article ne correspond à ces filtres.")).toBeInTheDocument();
  });

  it("active le filtre d'alertes quand il est demandé depuis le bandeau", () => {
    renderInventory([sampleItem, lowItem], true);
    const checkbox = screen.getByRole("checkbox", { name: "Alertes de stock uniquement" });
    expect(checkbox).toBeChecked();
    expect(screen.queryByText("Perceuse visseuse")).not.toBeInTheDocument();
    expect(screen.getByText("Disques à tronçonner")).toBeInTheDocument();
  });
});

describe("ItemModal", () => {
  it("valide un article complet et transmet les valeurs", () => {
    const onSubmit = vi.fn();
    render(<ItemModal title="Nouvel article" onSubmit={onSubmit} onClose={noop} />);

    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "  Scie sauteuse  " } });
    fireEvent.change(screen.getByLabelText(/Quantité/), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText(/Prix unitaire/), { target: { value: "89.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter l'article" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Scie sauteuse", quantity: 2, price: 89.5 }),
    );
  });

  it("bloque la soumission sans nom et affiche l'erreur", () => {
    const onSubmit = vi.fn();
    render(<ItemModal title="Nouvel article" onSubmit={onSubmit} onClose={noop} />);

    fireEvent.change(screen.getByLabelText(/Quantité/), { target: { value: "1.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter l'article" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("obligatoire");
  });

  it("refuse une quantité non entière", () => {
    const onSubmit = vi.fn();
    render(<ItemModal title="Nouvel article" onSubmit={onSubmit} onClose={noop} />);

    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Vis" } });
    fireEvent.change(screen.getByLabelText(/Quantité/), { target: { value: "2.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter l'article" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("entier");
  });
});
