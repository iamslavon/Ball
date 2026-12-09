using Ball.Application.Users;
using Ball.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Persistence;

public sealed class UserRepository(ApplicationDbContext db) : IUserStore
{
    public Task<User?> FindAsync(int id, CancellationToken cancellationToken) =>
        db.Users.FirstOrDefaultAsync(u => u.Id == id, cancellationToken);

    public Task<User?> FindByGoogleSubjectAsync(string googleSubject, CancellationToken cancellationToken) =>
        db.Users.FirstOrDefaultAsync(u => u.GoogleSubject == googleSubject, cancellationToken);

    public void Add(User user) => db.Users.Add(user);

    public Task SaveChangesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
