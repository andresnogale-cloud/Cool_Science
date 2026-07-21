"""
Digital illustration of the Ugi four-component reaction (Ugi-4CR).

Components:
  - Amine:           methylamine
  - Aldehyde:        benzaldehyde
  - Carboxylic acid: acetic acid
  - Isocyanide:      tert-butyl isocyanide
Product: alpha-acylamino amide (bis-amide)

Requires: pip install rdkit
Outputs:  ugi_reaction.png and ugi_reaction.svg
"""

from rdkit import Chem
from rdkit.Chem import AllChem, Draw
from rdkit.Chem.Draw import rdMolDraw2D

# Reaction written as reaction SMILES: reactants >> product
ugi_smiles = (
    "CN"                          # methylamine
    ".O=Cc1ccccc1"                # benzaldehyde
    ".CC(=O)O"                    # acetic acid
    ".[C-]#[N+]C(C)(C)C"          # tert-butyl isocyanide
    ">>"
    "CC(=O)N(C)C(c1ccccc1)C(=O)NC(C)(C)C"  # Ugi product
)

rxn = AllChem.ReactionFromSmarts(ugi_smiles, useSmiles=True)

# --- PNG output ---
drawer = rdMolDraw2D.MolDraw2DCairo(1400, 420)
opts = drawer.drawOptions()
opts.bondLineWidth = 2
opts.padding = 0.08
drawer.DrawReaction(rxn)
drawer.FinishDrawing()
with open("ugi_reaction.png", "wb") as f:
    f.write(drawer.GetDrawingText())

# --- SVG output (crisp at any size, nice for slides/papers) ---
svg_drawer = rdMolDraw2D.MolDraw2DSVG(1400, 420)
svg_drawer.drawOptions().bondLineWidth = 2
svg_drawer.DrawReaction(rxn)
svg_drawer.FinishDrawing()
with open("ugi_reaction.svg", "w") as f:
    f.write(svg_drawer.GetDrawingText())

print("Saved ugi_reaction.png and ugi_reaction.svg")
