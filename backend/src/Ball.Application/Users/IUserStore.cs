using Ball.Domain.Users;

namespace Ball.Application.Users;

/// <summary>Stored users. Implemented by the persistence layer (Ball.Api/Persistence).</summary>
public interface IUserStore
{
    Task<User?> FindAsync(int id, CancellationToken cancellationToken);
    Task<User?> FindByGoogleSubjectAsync(string googleSubject, CancellationToken cancellationToken);
    void Add(User user);
    /// <summary>Stores added and changed users; new users get their ids.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
