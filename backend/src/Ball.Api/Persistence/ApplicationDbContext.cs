using Ball.Domain.Leaderboards;
using Ball.Domain.Tracks;
using Ball.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Persistence;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public DbSet<Track> Tracks => Set<Track>();
    public DbSet<User> Users => Set<User>();
    public DbSet<TrackTime> Leaderboard => Set<TrackTime>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Track>(track =>
        {
            track.ToTable("Tracks");
            track.Property(t => t.Name).HasMaxLength(Track.MaxNameLength);
            track.HasIndex(t => t.Name).IsUnique();
            track.Ignore(t => t.IsPublished);
        });
        modelBuilder.Entity<User>(user =>
        {
            user.ToTable("Users");
            user.HasIndex(u => u.GoogleSubject).IsUnique();
            user.Property(u => u.Nickname).HasMaxLength(User.MaxNicknameLength);
        });
        modelBuilder.Entity<TrackTime>(trackTime =>
        {
            trackTime.ToTable("Leaderboard");
            trackTime.HasIndex(e => new { e.UserId, e.TrackId }).IsUnique(); // one best time per player and track
            trackTime.HasIndex(e => new { e.TrackId, e.TimeMs }); // leaderboard: fastest first
            trackTime.HasOne<User>().WithMany().HasForeignKey(e => e.UserId).OnDelete(DeleteBehavior.Cascade);
            trackTime.HasOne<Track>().WithMany().HasForeignKey(e => e.TrackId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
