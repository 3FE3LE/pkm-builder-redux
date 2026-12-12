import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GameLandingView } from "@/components/home/GameLandingView";
import { HomeLanding } from "@/components/home/HomeLanding";
import { GAME_LANDINGS } from "@/lib/gameLanding";

const mocked = vi.hoisted(() => ({
  push: vi.fn(),
  switchGame: vi.fn(),
  writeGameCookie: vi.fn(),
  game: "redux",
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocked.push }),
}));

vi.mock("@/components/providers/GameSync", () => ({
  writeGameCookie: mocked.writeGameCookie,
}));

vi.mock("@/lib/builderStore", () => ({
  useBuilderStore: (selector: (state: unknown) => unknown) =>
    selector({ switchGame: mocked.switchGame, run: { game: mocked.game } }),
}));

vi.mock("geist/font/pixel", () => ({
  GeistPixelCircle: { className: "geist-pixel-circle" },
}));

beforeEach(() => {
  mocked.push.mockReset();
  mocked.switchGame.mockReset();
  mocked.writeGameCookie.mockReset();
  mocked.game = "redux";
});

describe("HomeLanding", () => {
  it("presents both games with their guides and credits", () => {
    render(<HomeLanding />);

    expect(screen.getByRole("heading", { level: 1, name: /arma tu equipo/i }).textContent).toMatch(
      /Blaze Black 2 Redux.*Boundless Black 2/,
    );
    expect(screen.getByText("Builder centrado en la run")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Elige tu juego" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Empezar con Redux/ }).getAttribute("href")).toBe("/onboarding");
    expect(screen.getByRole("link", { name: /Empezar con Boundless Black 2/ }).getAttribute("href")).toBe("/onboarding");
    const guides = screen.getAllByRole("link", { name: "Ver guía" }).map((link) => link.getAttribute("href"));
    expect(guides).toEqual(["/redux", "/boundless-black-2"]);
    expect(screen.getByText(/AphexCubed/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Documentación de Boundless Black 2/ }).getAttribute("href")).toContain(
      "magickappy.github.io/boundless-black-2",
    );
  });

  it("activates the chosen game before entering the builder", () => {
    render(<HomeLanding />);

    fireEvent.click(screen.getByRole("link", { name: /Empezar con Boundless Black 2/ }));

    expect(mocked.switchGame).toHaveBeenCalledWith("bb2");
    expect(mocked.writeGameCookie).toHaveBeenCalledWith("bb2");
    expect(mocked.push).toHaveBeenCalledWith("/onboarding");
  });

  it("does not switch when the game is already active", () => {
    render(<HomeLanding />);

    fireEvent.click(screen.getByRole("link", { name: /Empezar con Redux/ }));

    expect(mocked.switchGame).not.toHaveBeenCalled();
    expect(mocked.writeGameCookie).toHaveBeenCalledWith("redux");
    expect(mocked.push).toHaveBeenCalledWith("/onboarding");
  });
});

describe("GameLandingView", () => {
  it("renders a dedicated Boundless Black 2 landing", () => {
    render(<GameLandingView landing={GAME_LANDINGS.bb2} />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/team builder de.*Boundless Black 2/);
    expect(screen.getByText("Level caps y combates")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Abrir la Boundless Black 2 Dex/ }).getAttribute("href")).toBe("/team/dex");
    expect(screen.getByRole("link", { name: GAME_LANDINGS.redux.title }).getAttribute("href")).toBe("/redux");
  });
});
