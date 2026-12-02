function updateS3ModelMeta() {
  state.stage3.model.y1Name = document.getElementById("s3Y1NameInput")?.value || "主目的物性 Y1";
  state.stage3.model.unit = document.getElementById("s3Y1UnitInput")?.value || "-";
  state.stage3.model.y1Target = parseFloat(document.getElementById("s3Y1TargetInput")?.value) || 80;
  state.stage3.model.y1Tol = parseFloat(document.getElementById("s3Y1TolInput")?.value) || 5;
  state.stage3.model.lambda = Math.max(0.0001, parseFloat(document.getElementById("s3LambdaInput")?.value) || 0.1);
  saveState();
  renderStage3();
}

function runRidgeFitAndRefresh() {
  updateS3ModelMeta();
  if (fitRidgeModel()) {
    renderAll();
    alert("累積データに基づきリッジ回帰モデルを再同定しました。");
  }
}
