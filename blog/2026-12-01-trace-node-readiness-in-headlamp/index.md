---
title: "Why is this node still tainted? Trace node readiness in Headlamp"
description: "Follow a worker from a NoSchedule taint to the readiness rule that placed it, then watch the node recover in Headlamp."
authors: [vishnu-kothakapu]
tags: [kubernetes, headlamp, plugins, node-readiness]
image: ./readiness-overview.png
draft: true
---

A new worker joins your cluster. The kubelet reports `Ready=True`, but a Pod still can't schedule there. You open the Node in Headlamp and find a `NoSchedule` taint. Which rule put it there, and what is it waiting for?

I reproduced this on a simulated worker called `kwok-node-0`, then used the Node Readiness Controller plugin in Headlamp to trace the taint to the network condition that kept it there.

<!--truncate-->

## Start on the Node

The Kubernetes Node Readiness Controller lets a cluster operator set prerequisites for scheduling. For example, a worker might need a network agent or a GPU driver to finish initializing. A `NodeReadinessRule` selects the workers it applies to, describes the conditions they must meet, and specifies the taint it manages. A Pod without a matching toleration can't schedule onto a node while that `NoSchedule` taint is present. [Controller documentation](https://github.com/kubernetes-sigs/node-readiness-controller) · [Kubernetes taints and tolerations](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/)

Open **Nodes**, choose the worker, and find **Node Readiness Lifecycle** above **Events**. This section reads the worker's `NodeReadinessEvaluation`, the controller's record of how the rules evaluated on that node. On `kwok-node-0`, the summary showed **NotAvailable**, one active taint (`readiness.k8s.io/cni-not-ready:NoSchedule`), and **Not Ready (1/6)** in the rules table, where `calico-cni-ready` was **Unsatisfied** while the other five rules were **Satisfied**.

Select **View Full Evaluation** to see what each rule was waiting for.

![The Node Readiness Lifecycle section for kwok-node-0 shows NotAvailable, Rules Status Not Ready (1/6), the active cni-not-ready taint on calico-cni-ready, and a View Full Evaluation button above Events.](./node-lifecycle.png)

## Follow one taint to its rule

In the evaluation view, the **Rules Progress** chips show **Total: 6**, **Satisfied: 5**, and **Unsatisfied: 1**. Expand `calico-cni-ready` to see what held the worker back. The **Readiness Conditions Breakdown** shows the condition the rule checked, the status the node reported, and the status the rule required.

| What the drawer showed | Value on this worker |
| --- | --- |
| Condition | `network.k8s.io/CalicoReady` |
| Current status | `False` |
| Required status | `True` |
| Rule result | **Unsatisfied** |
| Active taint | `readiness.k8s.io/cni-not-ready:NoSchedule` |

The rule defaults to `False` when `CalicoReady` is missing. On `kwok-node-0`, the condition was present and reported `False`, so I knew to look at the component reporting network readiness.

Select **Visit rule** to inspect the policy behind that result. The rule details show which node labels it selects, whether it requires all or any of its conditions, and whether it continues enforcing the check after startup. If you're reviewing a dry-run rule, its simulation shows the taint changes the controller predicts. Before you continue, return to the worker's evaluation and expand `calico-cni-ready` again.

![The expanded calico-cni-ready rule shows CalicoReady is False, requires True, and holds an active NoSchedule taint.](./rule-condition-blocked.png)

## Leave the evaluation open during recovery

I left the evaluation open and changed `CalicoReady` from `False` to `True`. Without a reload, all six rules showed **Satisfied**, the worker switched to **Available**, and **Active NRC Taints** showed **None**. The expanded rule recorded when the taint was removed and showed an unblock duration of 20 seconds.

The word **Available** specifically tells you the controller's readiness rules have cleared. Other taints and scheduling constraints (such as KWOK's own node-simulator taint during testing) can still affect a particular Pod.

![The same kwok-node-0 evaluation now shows Available and 6 of 6 rules satisfied. The expanded calico-cni-ready rule shows CalicoReady is True, lists Active NRC Taints as None, and records Taint Removed At.](./rule-condition-recovered.png)

## When you don't know which worker to open

Start at **Node Readiness → Overview**. **Rules Requiring Attention** surfaces rules with evaluation errors, active taints, or changes awaiting reconciliation (`Spec modified (pending sync)`). The counts are per rule. One rule in **Taints Present** can affect many workers. Open **Readiness Rules** to compare enforcement modes (`continuous` versus `bootstrap-only`), condition policies (`anyOf` versus `allOf`), and rule states (`OK`, `Dry Run`, `Pending`, `Failed`) across the cluster, or open **Node Evaluations** to search for a worker and inspect its result.

The overview also shows how the plugin determined controller health. A fresh leader-election Lease means a controller leader recently renewed its heartbeat. When the plugin uses Deployment readiness as a fallback, the badge identifies that source. If a rule appears stuck, you can check the heartbeat and the rule's last evaluation time separately.

![The Node Readiness overview shows an Active (Leader) controller badge, rule-level summary counts, and Rules Requiring Attention with active taints, evaluation errors, and pending sync status.](./readiness-overview.png)

![The Node Readiness Rules table lists rules across OK, Dry Run, Pending, and Failed states alongside continuous and bootstrap-only enforcement modes.](./readiness-rules.png)

## Opening the evaluations list at 100 and 1,500 workers

With the controller running, all **100 simulated workers** had complete evaluations for 20 rules each. The **Node Evaluations** list opened in a median of **1.52 seconds**. At 500 workers, writes began to conflict or time out; only **485** workers had complete evaluations when I paused the controller.

To measure the browser at **1,500 workers**, I used prepopulated evaluation records. In a separate verified run, Headlamp displayed **15 rows** per page but fetched **34.73 MiB** of decoded data for the full list. Opening it took a median of **7.82 seconds**. Once open, finding a worker took **829 milliseconds** and moving to the next page took **443 milliseconds**. [Methodology and results](https://github.com/vishnukothakapu/plugins/blob/45bfded14355b79331f211c5104b1af82efb3177/node-readiness-controller/docs/scale-testing.md)

## Try it on a worker you know

Enable per-node evaluations on the controller with `--enable-node-readiness-evaluation`. The evaluation views were added after `0.1.0-alpha`. Follow the plugin's [Developer Quickstart](https://github.com/headlamp-k8s/plugins/tree/main/node-readiness-controller#developer-quickstart) to build from `main`, copy the bundle into Headlamp's plugins directory, and reload Headlamp. I captured the screenshots in Headlamp `0.45.0` using a plugin build based on [`b74f61ef`](https://github.com/headlamp-k8s/plugins/commit/b74f61efc3d7dfb5f6567b1f398bd1ece1ade5af), with the pagination changes from [PR #1618](https://github.com/headlamp-k8s/plugins/pull/1618) applied.

To find a worker that already has an evaluation, run the following command.

```shell
kubectl get nodereadinessevaluations
```

Open that worker in Headlamp, choose **View Full Evaluation**, and expand one rule. Compare the node's reported status with the status the rule requires, then follow **Visit rule** to see why the check applies to that worker. If you find a case where the view doesn't explain a taint, open an issue in the [Headlamp plugins issue tracker](https://github.com/headlamp-k8s/plugins/issues).

I developed this plugin during my [CNCF LFX Mentorship](https://mentorship.lfx.linuxfoundation.org/) with Kubernetes SIG Node and the Headlamp community. Thanks to Ajay Sundar Karuppasamy, Anurag Pathak, and René Dudfield for their guidance.
