export type ThresholdMetrics = {
  threshold: number;
  tn: number;
  fp: number;
  fn: number;
  tp: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
};

/** Confusion matrix and metrics when "churn" means probability ≥ threshold. */
export function metricsAtThreshold(proba: number[], yTrue: number[], threshold: number): ThresholdMetrics {
  let tn = 0;
  let fp = 0;
  let fn = 0;
  let tp = 0;
  for (let i = 0; i < proba.length; i++) {
    const predicted = proba[i] >= threshold ? 1 : 0;
    if (yTrue[i] === 1) {
      if (predicted) tp++;
      else fn++;
    } else if (predicted) fp++;
    else tn++;
  }
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  return { threshold, tn, fp, fn, tp, accuracy: (tp + tn) / proba.length, precision, recall, f1 };
}
