using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Data;

public class BallDbContext(DbContextOptions<BallDbContext> options) : DbContext(options)
{
    public DbSet<Track> Tracks => Set<Track>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Track>(track =>
        {
            track.Property(t => t.Name).HasMaxLength(100);
            track.HasIndex(t => t.Name).IsUnique();
        });
    }
}
