using Ball.Application.Users;
using Ball.Domain.Users;

namespace Ball.Application.Tests.Users;

/// <summary>Users kept in a list; ids are handed out on save, like a database would.</summary>
internal sealed class InMemoryUserStore : IUserStore
{
    private readonly List<User> _users = [];
    private int _nextId = 1;

    public IReadOnlyList<User> Saved => _users.Where(u => u.Id != 0).ToList();
    public int SaveCount { get; private set; }

    public User Seed(User user)
    {
        Add(user);
        AssignIds();
        return user;
    }

    public Task<User?> FindAsync(int id, CancellationToken cancellationToken) =>
        Task.FromResult(_users.FirstOrDefault(u => u.Id == id && id != 0));

    public Task<User?> FindByGoogleSubjectAsync(string googleSubject, CancellationToken cancellationToken) =>
        Task.FromResult(_users.FirstOrDefault(u => u.GoogleSubject == googleSubject));

    public void Add(User user) => _users.Add(user);

    public Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        SaveCount++;
        AssignIds();
        return Task.CompletedTask;
    }

    private void AssignIds()
    {
        foreach (var user in _users.Where(u => u.Id == 0))
            typeof(User).GetProperty(nameof(User.Id))!.SetValue(user, _nextId++);
    }
}
