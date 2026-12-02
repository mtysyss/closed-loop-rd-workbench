function deleteFuncNodeCascade(nodeId) {
  const toDelete = new Set([nodeId]);
  let added = true;
  while (added) {
    added = false;
    for (const n of state.stage1.funcTree) {
      if (n.parentId && toDelete.has(n.parentId) && !toDelete.has(n.id)) { toDelete.add(n.id); added = true; }
    }
  }
  state.stage1.funcTree = state.stage1.funcTree.filter(n => !toDelete.has(n.id));
  saveState();
}

function deleteFtaNodeCascade(nodeId) {
  const toDelete = new Set([nodeId]);
  let added = true;
  while (added) {
    added = false;
    for (const n of state.stage2.ftaNodes) {
      if (n.parentId && toDelete.has(n.parentId) && !toDelete.has(n.id)) { toDelete.add(n.id); added = true; }
    }
  }
  state.stage2.ftaNodes = state.stage2.ftaNodes.filter(n => !toDelete.has(n.id));
  state.stage3.fmea.forEach(fm => { if (toDelete.has(fm.ftaNodeId)) fm.ftaNodeId = ""; });
  saveState();
}

function deleteFeatureCascade(featureId) {
  state.stage1.features = state.stage1.features.filter(f => f.id !== featureId);
  state.stage2.theories.forEach(th => { if (th.featureId === featureId) th.featureId = ""; });
  saveState();
}
