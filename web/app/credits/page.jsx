"use client";

// Credits page: the people who made DonorBridge, in alphabetical order (by first name).

import View from "@/components/View";

const TEAM = [
  "Anirudh Gupta",
  "Charulekha Rajesh",
  "Sanjay Keerthan",
  "Subhani Mahabu Mohammad",
  "Vasumitra Gajbhiye"
];

export default function CreditsPage() {
  return (
    <View id="view-credits" label="Credits">
      <Credits />
    </View>
  );
}

// Turns 1 into "01", 2 into "02" and so on.
function twoDigits(number) {
  if (number < 10) {
    return "0" + number;
  }
  return String(number);
}

function Credits() {
  return (
    <div className="ps-page">
      <div className="view-head">
        <div>
          <p className="micro" data-in="">Credits</p>
          <h2 className="title reveal">The team behind DonorBridge.</h2>
        </div>
      </div>

      <ol className="credit-list">
        {TEAM.map((name, index) => (
          <li key={name} className="credit-row" data-in="" style={{ "--i": index + 1 }}>
            <span className="micro">{twoDigits(index + 1)}</span>
            <span className="credit-name">{name}</span>
          </li>
        ))}
      </ol>

      <p className="ps-sources">Names are listed in alphabetical order.</p>
    </div>
  );
}
