import "./AnimatedBackground.css";

const PETALS = [
  { color: "#F8D7E0", size: 14, left: "6%", duration: 18, delay: -2, drift: "36px" },
  { color: "#D9A3AB", size: 10, left: "14%", duration: 22, delay: -8, drift: "-28px" },
  { color: "#FFFFFF", size: 12, left: "22%", duration: 15, delay: -4, drift: "48px" },
  { color: "#F8D7E0", size: 18, left: "31%", duration: 25, delay: -11, drift: "-18px" },
  { color: "#E8CFC4", size: 9, left: "39%", duration: 13, delay: -6, drift: "22px" },
  { color: "#FFFFFF", size: 16, left: "47%", duration: 20, delay: -14, drift: "-40px" },
  { color: "#D9A3AB", size: 11, left: "55%", duration: 17, delay: -1, drift: "30px" },
  { color: "#F8D7E0", size: 15, left: "63%", duration: 24, delay: -9, drift: "-24px" },
  { color: "#FFFFFF", size: 8, left: "70%", duration: 12, delay: -3, drift: "18px" },
  { color: "#E8CFC4", size: 13, left: "76%", duration: 19, delay: -12, drift: "-34px" },
  { color: "#D9A3AB", size: 17, left: "82%", duration: 23, delay: -7, drift: "26px" },
  { color: "#FFFFFF", size: 10, left: "88%", duration: 16, delay: -15, drift: "-16px" },
];

export function AnimatedBackground({
  desktopSrc = "/images/petals-desktop.webp",
  mobileSrc = "/images/petals-mobile.webp",
  petals = true,
}) {
  return (
    <div className="anim-bg" aria-hidden="true">
      <div
        className="anim-bg-photo"
        style={{
          "--bg-mobile": `url("${mobileSrc}")`,
          "--bg-desktop": `url("${desktopSrc}")`,
        }}
      />
      <div className="anim-bg-veil" />
      {petals
        ? PETALS.map((petal, index) => (
            <span
              key={index}
              className="anim-petal"
              style={{
                background: petal.color,
                width: petal.size,
                height: petal.size * 1.45,
                left: petal.left,
                animationDuration: `${petal.duration}s`,
                animationDelay: `${petal.delay}s`,
                "--drift": petal.drift,
              }}
            />
          ))
        : null}
    </div>
  );
}
