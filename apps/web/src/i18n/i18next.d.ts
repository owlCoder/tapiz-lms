import "i18next";

declare module "i18next" {
  interface CustomTypeOptions {
    // `t` is passed around as a plain `(key, options?) => string`, and many keys are
    // built at runtime, so their variables cannot be known to the compiler.
    strictInterpolationChecks: false;
  }
}
