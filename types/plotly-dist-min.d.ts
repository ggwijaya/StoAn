// plotly.js-dist-min ships no types; we use @types/plotly.js for the API surface.
declare module "plotly.js-dist-min" {
  import * as Plotly from "plotly.js";
  export = Plotly;
}
