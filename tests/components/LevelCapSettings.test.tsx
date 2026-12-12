import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { LevelCapNotice } from "@/components/team/shared/LevelCapNotice";
import { LevelCapSettings } from "@/components/team/settings/LevelCapSettings";
import { useBuilderStore } from "@/lib/builderStore";
import { createEmptyRunState } from "@/lib/runState";

describe("LevelCapSettings", () => {
  beforeEach(() => {
    useBuilderStore.setState({ run: createEmptyRunState("bb2") });
  });

  it("is hidden for games without documented caps", () => {
    useBuilderStore.setState({ run: createEmptyRunState("redux") });
    const { container } = render(<LevelCapSettings />);
    expect(container.textContent).toBe("");
  });

  it("enables the cap, picks badges and warns in the editor", async () => {
    const user = userEvent.setup();
    render(
      <>
        <LevelCapSettings />
        <LevelCapNotice level={30} />
      </>,
    );

    expect(screen.queryByRole("status")).toBeNull();
    await user.click(screen.getByRole("switch", { name: /level cap/i }));
    expect(screen.getByRole("status").textContent).toMatch(/Lv 15/);

    await user.click(screen.getByRole("radio", { name: /2 med\./ }));
    expect(screen.getByRole("status").textContent).toMatch(/Lv 28.*Burgh/);

    await user.click(screen.getByRole("radio", { name: /3 med\./ }));
    expect(screen.queryByRole("status")).toBeNull();
  });
});
