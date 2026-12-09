using Ball.Domain.Results;
using Ball.Domain.Tracks;
using Ball.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Persistence;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public DbSet<Track> Tracks => Set<Track>();
    public DbSet<User> Users => Set<User>();
    public DbSet<BestTime> BestTimes => Set<BestTime>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Track>(track =>
        {
            track.Property(t => t.Name).HasMaxLength(Track.MaxNameLength);
            track.HasIndex(t => t.Name).IsUnique();
            track.Ignore(t => t.IsPublished);
        });
        modelBuilder.Entity<User>(user =>
        {
            user.HasIndex(u => u.GoogleSubject).IsUnique();
            user.Property(u => u.Nickname).HasMaxLength(User.MaxNicknameLength);
        });
        modelBuilder.Entity<BestTime>(best =>
        {
            best.HasIndex(b => new { b.UserId, b.TrackId }).IsUnique(); // one best time per player and track
            best.HasIndex(b => new { b.TrackId, b.TimeMs }); // leaderboard: fastest first
            best.HasOne<User>().WithMany().HasForeignKey(b => b.UserId).OnDelete(DeleteBehavior.Cascade);
            best.HasOne<Track>().WithMany().HasForeignKey(b => b.TrackId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
