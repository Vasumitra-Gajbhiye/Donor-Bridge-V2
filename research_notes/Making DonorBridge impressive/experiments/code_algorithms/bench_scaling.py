"""Runtime vs pool size for GreedySolver, ExactSolver (team + variants) and IlpSolver.

Each exact solve runs in its own process with a hard 60 s limit.
Results go to results/scaling.json and are printed as tables.

Run from the repo root:
  uv run python <this file>
"""

import json
import multiprocessing
import os
import statistics
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

SIZES = [6, 8, 10, 12, 14, 16, 18, 20, 25, 30, 40, 50, 100]
SEEDS = [0, 1, 2, 3, 4]
P_MAIN = 0.8
TIME_LIMIT = 60.0
WORKERS = 4
OUT = os.path.join(HERE, "results", "scaling.json")

EXACT_KINDS = ["team_exact", "V1", "V2", "V3b", "V4", "V5"]


def run_one(kind, n, seed, p, conn):
    """Runs in a child process. Sends back a dict."""
    import exp_common as E
    sys.setrecursionlimit(1000)  # Python default, like the team's code
    pool = E.make_pool(n, seed)
    rings = E.find_rings(pool, 3)
    result = {"kind": kind, "n": n, "seed": seed, "p": p, "rings": len(rings)}
    try:
        if kind == "greedy":
            solver = E.GreedySolver()
            repeats = 0
            start = time.perf_counter()
            while True:
                plan = solver.solve(list(rings), p)
                repeats += 1
                if time.perf_counter() - start > 0.2:
                    break
            result["seconds"] = (time.perf_counter() - start) / repeats
        elif kind == "ilp":
            solver = E.IlpSolver()
            start = time.perf_counter()
            plan = solver.solve(list(rings), p)
            result["seconds"] = time.perf_counter() - start
        elif kind == "find_rings":
            repeats = 0
            start = time.perf_counter()
            while True:
                E.find_rings(pool, 3)
                repeats += 1
                if time.perf_counter() - start > 0.2:
                    break
            result["seconds"] = (time.perf_counter() - start) / repeats
            plan = []
        elif kind == "team_exact":
            solver = E.ExactSolver()
            start = time.perf_counter()
            plan = solver.solve(list(rings), p)
            result["seconds"] = time.perf_counter() - start
            if result["seconds"] < 15:
                counter = E.CountingExactV0()
                counter.solve(list(rings), p)
                result["nodes"] = counter.nodes
                result["bound_prunes"] = counter.bound_prunes
                result["clash_skips"] = counter.clash_skips
                result["bound_calls"] = counter.bound_calls
        else:
            classes = {"V1": E.ExactSetV1, "V2": E.ExactSetSortedDescV2, "V3b": E.ExactMemoReducedV3b,
                       "V4": E.ExactIncumbentV4, "V5": E.ExactFamilyV5}
            solver = classes[kind]()
            start = time.perf_counter()
            plan = solver.solve(list(rings), p)
            result["seconds"] = time.perf_counter() - start
            result["nodes"] = solver.nodes
            result["bound_prunes"] = solver.bound_prunes
            if hasattr(solver, "memo_hits"):
                result["memo_hits"] = solver.memo_hits
        result["value"] = E.plan_value(plan, p)
        result["status"] = "ok"
    except RecursionError:
        result["status"] = "RecursionError"
        result["seconds"] = None
    except MemoryError:
        result["status"] = "MemoryError"
        result["seconds"] = None
    conn.send(result)
    conn.close()


def run_tasks(tasks):
    """Run tasks (kind, n, seed, p) with at most WORKERS at once, killing any over TIME_LIMIT."""
    results = []
    waiting = list(tasks)
    running = []  # (process, parent_conn, task, start_time)
    while waiting or running:
        while waiting and len(running) < WORKERS:
            task = waiting.pop(0)
            parent_conn, child_conn = multiprocessing.Pipe(duplex=False)
            process = multiprocessing.Process(target=run_one, args=(task[0], task[1], task[2], task[3], child_conn))
            process.start()
            running.append((process, parent_conn, task, time.perf_counter()))
        still_running = []
        for process, parent_conn, task, started in running:
            if parent_conn.poll():
                results.append(parent_conn.recv())
                process.join()
            elif not process.is_alive():
                results.append({"kind": task[0], "n": task[1], "seed": task[2], "p": task[3],
                                "status": "crashed", "seconds": None})
            elif time.perf_counter() - started > TIME_LIMIT + 5:  # +5 s for imports / pool building
                process.terminate()
                process.join()
                results.append({"kind": task[0], "n": task[1], "seed": task[2], "p": task[3],
                                "status": "timeout", "seconds": None})
            else:
                still_running.append((process, parent_conn, task, started))
        running = still_running
        time.sleep(0.02)
    return results


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    all_results = []
    # Fast solvers: every size (+200)
    fast_tasks = []
    for n in SIZES + [200]:
        for seed in SEEDS:
            fast_tasks.append(("greedy", n, seed, P_MAIN))
            fast_tasks.append(("ilp", n, seed, P_MAIN))
            fast_tasks.append(("find_rings", n, seed, P_MAIN))
    print("running", len(fast_tasks), "fast tasks", flush=True)
    all_results += run_tasks(fast_tasks)

    # Exact solvers: size by size, stop a kind once most seeds time out
    stopped = {}
    for p in (P_MAIN, 1.0):
        stopped = {}
        for n in SIZES:
            tasks = []
            for kind in EXACT_KINDS:
                if p == 1.0 and kind not in ("team_exact", "V5"):
                    continue
                if stopped.get(kind):
                    continue
                for seed in SEEDS:
                    tasks.append((kind, n, seed, p))
            if not tasks:
                break
            t0 = time.time()
            batch = run_tasks(tasks)
            all_results += batch
            for kind in EXACT_KINDS:
                kind_results = [r for r in batch if r["kind"] == kind]
                if not kind_results:
                    continue
                bad = [r for r in kind_results if r["status"] != "ok"]
                if len(bad) >= 3:
                    stopped[kind] = True
                ok_times = [r["seconds"] for r in kind_results if r["status"] == "ok"]
                med = statistics.median(ok_times) if ok_times else None
                print(f"p={p} n={n:3d} {kind:10s} ok={len(ok_times)} bad={[r['status'] for r in bad]} "
                      f"median={med}", flush=True)
            print(f"  (batch took {time.time() - t0:.1f} s)", flush=True)
            with open(OUT, "w") as f:
                json.dump(all_results, f, indent=1)
    with open(OUT, "w") as f:
        json.dump(all_results, f, indent=1)
    print("saved", OUT)


if __name__ == "__main__":
    main()
