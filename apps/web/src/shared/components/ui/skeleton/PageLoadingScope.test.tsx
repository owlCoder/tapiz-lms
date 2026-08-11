import { useState } from "react";
import { fireEvent, render } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { PageLoadingScope } from "./PageLoadingScope";
import { PageLoadingState } from "./PageLoadingState";

function LoadingSequence() {
  const [phase, setPhase] = useState(0);
  const navigate = useNavigate();

  return (
    <>
      {phase === 0 ? (
        <>
          <PageLoadingState />
          <PageLoadingState size="compact" />
        </>
      ) : <PageLoadingState />}
      <button type="button" onClick={() => setPhase(1)}>next query</button>
      <button type="button" onClick={() => navigate("?section=appearance")}>query parameter</button>
      <button type="button" onClick={() => navigate("/next")}>next route</button>
    </>
  );
}

describe("PageLoadingScope", () => {
  it("shows the branded loader once per route and uses quiet skeletons afterwards", () => {
    const view = render(
      <MemoryRouter initialEntries={["/first"]}>
        <PageLoadingScope>
          <LoadingSequence />
        </PageLoadingScope>
      </MemoryRouter>,
    );

    expect(view.container.querySelectorAll(".tapiz-loader")).toHaveLength(1);
    expect(view.container.querySelectorAll(".tapiz-section-loader")).toHaveLength(1);

    fireEvent.click(view.getByRole("button", { name: "next query" }));
    expect(view.container.querySelectorAll(".tapiz-loader")).toHaveLength(0);
    expect(view.container.querySelectorAll(".tapiz-section-loader")).toHaveLength(1);

    fireEvent.click(view.getByRole("button", { name: "query parameter" }));
    expect(view.container.querySelectorAll(".tapiz-loader")).toHaveLength(0);
    expect(view.container.querySelectorAll(".tapiz-section-loader")).toHaveLength(1);

    fireEvent.click(view.getByRole("button", { name: "next route" }));
    expect(view.container.querySelectorAll(".tapiz-loader")).toHaveLength(1);
    expect(view.container.querySelectorAll(".tapiz-section-loader")).toHaveLength(1);
  });
});
