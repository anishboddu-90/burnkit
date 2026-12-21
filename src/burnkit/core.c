/*
 * Adapted from earlier project implementations of the explicit tree search,
 * failed-state cache and path bound. This search also uses the leaf bound
 * and branches over radius slots for a deepest uncovered vertex.
 *
 * Input is a validated tree in CSR layout and ascending radius slots, each
 * radius in [0,n-1]. The output uses the original vertex labels.
 */
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#ifndef BK_WORDS
#define BK_WORDS 5
#endif
#define MAX_ORDER (64 * BK_WORDS)
#define MAX_SLOTS 24
#define MEMO_SIZE 8192
#ifndef BK_MEMO_START
#define BK_MEMO_START 256
#endif

typedef struct { uint64_t word[BK_WORDS]; } Bits;
typedef struct { Bits uncovered; uint32_t slots; } Failure;

typedef struct {
    int order, slots;
    const int *offset, *neighbor, *radius;
    int *centres;
    int bfs_order[MAX_ORDER], label[MAX_ORDER], parent[MAX_ORDER];
    int ball_bound[MAX_SLOTS], path_bound[MAX_SLOTS];
    unsigned char cached[MAX_ORDER];
    Bits balls[MAX_ORDER][MAX_SLOTS], diameter;
    Failure *memo;
    unsigned visited;
} Search;

static void set_bit(Bits *bits, int index)
{
    bits->word[index / 64] |= UINT64_C(1) << (index % 64);
}

static int deepest(Bits bits)
{
    for (int i = BK_WORDS - 1; i >= 0; --i)
        if (bits.word[i])
            return 64 * i + 63 - __builtin_clzll(bits.word[i]);
    return -1;
}

static int size(Bits bits)
{
    int count = 0;
    for (int i = 0; i < BK_WORDS; ++i)
        count += __builtin_popcountll(bits.word[i]);
    return count;
}

static void bfs(const Search *s, int start, int distance[], int parents[], int queue[])
{
    for (int v = 0; v < s->order; ++v)
        distance[v] = -1;
    int tail = 0;
    queue[tail++] = start;
    distance[start] = 0;
    parents[start] = -1;
    for (int head = 0; head < tail; ++head) {
        int v = queue[head];
        for (int j = s->offset[v]; j < s->offset[v + 1]; ++j) {
            int w = s->neighbor[j];
            if (distance[w] == -1) {
                distance[w] = distance[v] + 1;
                parents[w] = v;
                queue[tail++] = w;
            }
        }
    }
}

static void prepare_root(Search *s)
{
    int distance[MAX_ORDER], parents[MAX_ORDER], queue[MAX_ORDER];
    bfs(s, 0, distance, parents, queue);
    bfs(s, queue[s->order - 1], distance, parents, s->bfs_order);

    for (int i = 0; i < s->order; ++i)
        s->label[s->bfs_order[i]] = i;
    for (int i = 0; i < s->order; ++i) {
        int p = parents[s->bfs_order[i]];
        s->parent[i] = p == -1 ? -1 : s->label[p];
    }
    for (int i = s->order - 1; i >= 0; i = s->parent[i])
        set_bit(&s->diameter, i);
}

static void cache_balls(Search *s, int centre)
{
    int depth[MAX_ORDER], queue[MAX_ORDER];
    for (int v = 0; v < s->order; ++v)
        depth[v] = -1;
    int head = 0, tail = 0;
    int label = s->bfs_order[centre];
    queue[tail++] = label;
    depth[label] = 0;
    Bits covered = {0};
    for (int slot = 0; slot < s->slots; ++slot) {
        while (head < tail && depth[queue[head]] <= s->radius[slot]) {
            int v = queue[head++];
            set_bit(&covered, s->label[v]);
            if (depth[v] == s->radius[s->slots - 1])
                continue;
            for (int j = s->offset[v]; j < s->offset[v + 1]; ++j) {
                int w = s->neighbor[j];
                if (depth[w] == -1) {
                    depth[w] = depth[v] + 1;
                    queue[tail++] = w;
                }
            }
        }
        s->balls[centre][slot] = covered;
    }
    s->cached[centre] = 1;
}

static unsigned memo_index(Bits uncovered, uint32_t slots)
{
    uint64_t hash = (uint64_t)slots * UINT64_C(0x9e3779b97f4a7c15);
    for (int i = 0; i < BK_WORDS; ++i) {
        hash ^= uncovered.word[i] + UINT64_C(0x9e3779b97f4a7c15) + (hash << 6) + (hash >> 2);
        hash *= UINT64_C(0xbf58476d1ce4e5b9);
    }
    return (unsigned)(hash >> 32) % MEMO_SIZE;
}

static int search(Search *s, Bits uncovered, uint32_t available, int total_bound, int line_bound)
{
    int u = deepest(uncovered);
    if (u < 0)
        return 1;
    if (!available || size(uncovered) > total_bound)
        return 0;

    Bits on_line;
    for (int i = 0; i < BK_WORDS; ++i)
        on_line.word[i] = uncovered.word[i] & s->diameter.word[i];
    if (size(on_line) > line_bound)
        return 0;

    if (s->visited < BK_MEMO_START && ++s->visited == BK_MEMO_START)
        s->memo = calloc(MEMO_SIZE, sizeof(*s->memo)); /* A failed allocation only disables the cache. */
    Failure *entry = NULL;
    if (s->memo) {
        entry = &s->memo[memo_index(uncovered, available)];
        if (entry->slots == available &&
            memcmp(entry->uncovered.word, uncovered.word, sizeof uncovered.word) == 0)
            return 0;
    }

    int previous_radius = -1;
    uint32_t choices = available;
    while (choices) {
        int slot = 31 - __builtin_clz(choices);
        uint32_t bit = UINT32_C(1) << slot;
        choices ^= bit;
        int r = s->radius[slot];
        if (r == previous_radius)
            continue; /* Equal-radius slots are interchangeable for the decision. */
        previous_radius = r;

        int centre = u;
        for (int step = 0; step < r && s->parent[centre] >= 0; ++step)
            centre = s->parent[centre];
        if (!s->cached[centre])
            cache_balls(s, centre);

        Bits next;
        for (int i = 0; i < BK_WORDS; ++i)
            next.word[i] = uncovered.word[i] & ~s->balls[centre][slot].word[i];
        if (search(s, next, available ^ bit, total_bound - s->ball_bound[slot],
                   line_bound - s->path_bound[slot])) {
            s->centres[slot] = s->bfs_order[centre];
            return 1;
        }
    }
    if (entry) {
        entry->uncovered = uncovered;
        entry->slots = available;
    }
    return 0;
}

int bk_order_limit(void) { return MAX_ORDER; }
int bk_slot_limit(void) { return MAX_SLOTS; }

int bk_find_cover(int n, const int *offset, const int *neighbor, int slots,
                  const int *radius, int *centres)
{
    if (n < 1 || n > MAX_ORDER || slots < 0 || slots > MAX_SLOTS)
        return -1;
    Search s;
    s.order = n;
    s.slots = slots;
    s.offset = offset;
    s.neighbor = neighbor;
    s.radius = radius;
    s.centres = centres;
    s.diameter = (Bits){0};
    s.memo = NULL;
    s.visited = 0;
    memset(s.cached, 0, (size_t)n);

    for (int i = 0; i < slots; ++i) {
        if (radius[i] < 0 || radius[i] >= n || (i && radius[i] < radius[i - 1]))
            return -1;
        centres[i] = 0;
    }
    prepare_root(&s);

    int leaves = 0, total_bound = 0, line_bound = 0;
    for (int v = 0; v < n; ++v)
        leaves += offset[v + 1] - offset[v] == 1;
    for (int i = 0; i < slots; ++i) {
        int bound = 1 + leaves * radius[i];
        s.ball_bound[i] = bound < n ? bound : n;
        s.path_bound[i] = 1 + 2 * radius[i];
        total_bound += s.ball_bound[i];
        line_bound += s.path_bound[i];
    }
    Bits uncovered = {0};
    for (int v = 0; v < n; ++v)
        set_bit(&uncovered, v);
    int found = search(&s, uncovered, (UINT32_C(1) << slots) - 1, total_bound, line_bound);
    free(s.memo);
    return found;
}
