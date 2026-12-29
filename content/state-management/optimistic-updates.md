---
title: "How do you implement optimistic updates that survive failures and quick clicks?"
tags: [state-management, react]
difficulty: hard
---

# Question

A like button should respond instantly. Implement it with rollback on failure. What goes wrong when the user clicks several times quickly, or when a refetch finishes in the middle?

# Answer

Show the expected result straight away, send the request, and put things right if it fails. With TanStack Query:

```jsx
function useLike(postId) {
  const queryClient = useQueryClient();
  const queryKey = ['post', postId];

  return useMutation({
    mutationKey: ['like', postId],
    scope: { id: `like-${postId}` },
    mutationFn: (liked) => api.setLiked(postId, liked),

    onMutate: async (liked) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (post) =>
        post && post.liked !== liked
          ? { ...post, liked, likeCount: post.likeCount + (liked ? 1 : -1) }
          : post
      );
      return { previous };
    },

    onError: (_error, _liked, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      toast("Couldn't save your like.");
    },

    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: ['like', postId] }) === 1) {
        return queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
```

**What each part prevents:**

- **`cancelQueries`:** a refetch that started before the click would finish after it and overwrite the new state with old data. The heart fills, empties, and fills again.
- **The snapshot** gives rollback something to restore.
- **`invalidateQueries` at the end** replaces your guess with the server's answer. Other people may have liked the post too.
- **The `isMutating` check:** with several mutations running, refetching after the first would show a state without the later ones. Only the last one refetches.

**Quick clicks:**

- **Send the wanted state, not a toggle.** `PUT /like` with `{ liked: true }` gives the same result if it is repeated. "Toggle" sent twice after a timeout undoes itself.
- **Order.** Like then unlike can reach the server reversed. `scope` makes mutations with the same id run one after the other. You can also wait for the user to stop clicking and send only the final state.
- **Rollback with overlapping changes.** If the first of two mutations fails, restoring its snapshot also removes the second one's change. The refetch at the end corrects it. The stricter design keeps the server state and a list of pending changes apart, and computes what's shown from both, so that removing one failed change leaves the others.

React's `useOptimistic` follows that second design. It shows a temporary value while an action runs and returns to the real one when it ends, so there is no manual rollback.

**Failure needs a message.** If the heart quietly empties again, the user thinks they misclicked. Keep what they typed if it was a comment, and offer a retry.

**When not to be optimistic:** payments, anything hard to undo, and anything the server often refuses, such as booking the last seat. For a new item, use a temporary client id and mark it as pending until the server confirms.
