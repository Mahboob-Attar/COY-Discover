// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { ProfilePhoto } from "@/components/common/ProfilePhoto";
import { ActionButtons } from "@/components/discover/ActionButtons";
import { MatchModal } from "@/components/discover/MatchModal";
import { ProfileCardFace } from "@/components/profile/ProfileCardFace";
import { makeMatch, makeProfile } from "./helpers";

describe("ProfileCardFace", () => {
  it("shows name, age, location, bio and every interest", () => {
    const profile = makeProfile("u1", "Aanya", {
      age: 24,
      location: "Pune",
      interests: ["Pottery", "Chai"],
    });
    render(<ProfileCardFace profile={profile} />);

    expect(screen.getByRole("heading", { name: /Aanya\s*24/ })).toBeInTheDocument();
    expect(screen.getByText("Pune")).toBeInTheDocument();
    expect(screen.getByText(/long walks/)).toBeInTheDocument();
    expect(screen.getByText("Pottery")).toBeInTheDocument();
    expect(screen.getByText("Chai")).toBeInTheDocument();
  });

  it("omits the interests list when there are none", () => {
    render(<ProfileCardFace profile={makeProfile("u1", "Aanya", { interests: [] })} />);
    expect(screen.queryByRole("list", { name: "Interests" })).not.toBeInTheDocument();
  });
});

describe("ProfilePhoto", () => {
  it("falls back to an initial when the image fails to load", () => {
    render(<ProfilePhoto src="/missing.svg" name="Meera" className="size-10" />);
    fireEvent.error(screen.getByAltText("Photo of Meera"));

    expect(screen.getByRole("img", { name: /Meera, photo unavailable/ })).toHaveTextContent("M");
  });
});

describe("ActionButtons", () => {
  it("calls the matching handler for each button", () => {
    const onPass = vi.fn();
    const onLike = vi.fn();
    render(<ActionButtons name="Kabir" disabled={false} onPass={onPass} onLike={onLike} />);

    fireEvent.click(screen.getByRole("button", { name: "Like Kabir" }));
    fireEvent.click(screen.getByRole("button", { name: "Pass on Kabir" }));
    expect(onLike).toHaveBeenCalledTimes(1);
    expect(onPass).toHaveBeenCalledTimes(1);
  });

  it("disables both buttons while a swipe is being saved", () => {
    render(<ActionButtons name="Kabir" disabled onPass={vi.fn()} onLike={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Like Kabir" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pass on Kabir" })).toBeDisabled();
  });
});

describe("MatchModal", () => {
  it("renders nothing without a match", () => {
    render(<MatchModal match={null} onKeepSwiping={vi.fn()} onViewMatches={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("celebrates the match and offers both next steps", () => {
    const onKeepSwiping = vi.fn();
    const onViewMatches = vi.fn();
    render(
      <MatchModal
        match={makeMatch(makeProfile("u3", "Meera"))}
        onKeepSwiping={onKeepSwiping}
        onViewMatches={onViewMatches}
      />,
    );

    expect(screen.getByRole("dialog", { name: /It’s a match!/ })).toBeInTheDocument();
    expect(screen.getByText(/You and Meera liked each other/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "See your matches" }));
    fireEvent.click(screen.getByRole("button", { name: "Keep swiping" }));
    expect(onViewMatches).toHaveBeenCalledTimes(1);
    expect(onKeepSwiping).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape and moves focus into the dialog", () => {
    const onKeepSwiping = vi.fn();
    render(
      <MatchModal
        match={makeMatch(makeProfile("u3", "Meera"))}
        onKeepSwiping={onKeepSwiping}
        onViewMatches={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Keep swiping" })).toHaveFocus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onKeepSwiping).toHaveBeenCalled();
  });
});
